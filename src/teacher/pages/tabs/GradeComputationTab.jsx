import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { gradebook } from '../../../api'
import { EMPTY_BOOK, computeGrade, fmt, groupItems, normalizeBook, pct, uid } from '../../../shared/gradebook'
import './GradeComputationTab.css'

const SAVE_DELAY = 700

// Searchable student selector: type a name to filter, use the arrow keys + Enter, or click.
function StudentPicker({ students, value, onChange }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const box = useRef(null)
  const input = useRef(null)
  const list = useRef(null)

  const index = students.findIndex((s) => s.id === value)
  const selected = students[index]

  const matches = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    return students.filter((s) => words.every((w) => s.name.toLowerCase().includes(w)))
  }, [students, query])

  // close when clicking anywhere outside
  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (!box.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  useEffect(() => {
    if (open) input.current?.focus()
  }, [open])

  // keep the highlighted row visible while moving with the arrow keys
  useEffect(() => {
    list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  const openPicker = () => {
    setQuery('')
    setActive(Math.max(0, index))
    setOpen(true)
  }

  const pick = (s) => {
    onChange(s.id)
    setOpen(false)
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, matches.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (matches[active]) pick(matches[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="gc-picker" ref={box}>
      <div className="gc-picker-main">
        <button
          type="button"
          className="gc-picker-btn"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => (open ? setOpen(false) : openPicker())}
        >
          <span>{selected?.name || 'Select student'}</span>
          <i aria-hidden="true">▾</i>
        </button>

        {open && (
          <div className="gc-picker-pop">
            <input
              ref={input}
              type="search"
              className="gc-picker-search"
              placeholder="Search student name..."
              aria-label="Search student"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setActive(0)
              }}
              onKeyDown={onKeyDown}
            />
            <ul className="gc-picker-list" role="listbox" ref={list}>
              {matches.map((s, i) => (
                <li
                  key={s.id}
                  role="option"
                  aria-selected={s.id === value}
                  data-i={i}
                  className={`gc-picker-item${i === active ? ' active' : ''}${s.id === value ? ' current' : ''}`}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    pick(s)
                  }}
                >
                  {s.name}
                </li>
              ))}
              {matches.length === 0 && <li className="gc-picker-empty">No student found</li>}
            </ul>
            <div className="gc-picker-foot">
              {matches.length} of {students.length} students
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// remove items (and every student's score for them)
function dropActivities(book, ids) {
  if (ids.length === 0) return book
  const scores = {}
  Object.entries(book.scores).forEach(([student, sc]) => {
    scores[student] = Object.fromEntries(Object.entries(sc).filter(([id]) => !ids.includes(id)))
  })
  return { ...book, scores, activities: book.activities.filter((a) => !ids.includes(a.id)) }
}

// focus: { enrollmentid, periodId } opens the tab on one student (from Students or after recording a quiz)
function GradeComputationTab({ course, roster, focus, onFocusUsed }) {
  const code = course.coursecode
  const [book, setBook] = useState(null)
  const [status, setStatus] = useState('loading') // loading | saved | saving | error
  const [message, setMessage] = useState('')
  const [pickedId, setPickedId] = useState(focus?.enrollmentid ? String(focus.enrollmentid) : '')
  const [periodId, setPeriodId] = useState(focus?.periodId || '')
  const [showSettings, setShowSettings] = useState(false)
  const [form, setForm] = useState({ component: '', group: '', name: '', score: '', max: '' })

  // the focus only applies to the first open, so coming back later does not jump to an old student
  useEffect(() => {
    if (focus && onFocusUsed) onFocusUsed()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const bookRef = useRef(null)
  const timer = useRef(null)
  const dirty = useRef(false)

  // ---------- load once, then keep saving to the server ----------
  const flush = useCallback(async () => {
    clearTimeout(timer.current)
    if (!dirty.current || !bookRef.current) return
    dirty.current = false
    try {
      await gradebook.save(code, bookRef.current)
      setStatus(dirty.current ? 'saving' : 'saved')
      setMessage('')
    } catch (err) {
      dirty.current = true
      setStatus('error')
      setMessage(err.message)
    }
  }, [code])

  useEffect(() => {
    let cancelled = false
    gradebook
      .get(code)
      .then((saved) => {
        if (cancelled) return
        let start = saved
        if (!saved || !saved.config) {
          // one-time move of a gradebook that used to live only in this browser
          try {
            const old = localStorage.getItem(`globai-gradebook-v2-${code}`)
            if (old) {
              start = JSON.parse(old)
              dirty.current = true
            }
          } catch {
            start = null
          }
        }
        bookRef.current = normalizeBook(start)
        setBook(bookRef.current)
        setStatus('saved')
        if (dirty.current) timer.current = setTimeout(flush, 0)
      })
      .catch((err) => {
        if (cancelled) return
        setStatus('error')
        setMessage(err.message)
      })
    return () => {
      cancelled = true
      flush() // do not lose the last edit when the teacher leaves the tab
    }
  }, [code, flush])

  const update = useCallback(
    (fn) => {
      if (!bookRef.current) return
      bookRef.current = fn(bookRef.current)
      setBook(bookRef.current)
      dirty.current = true
      setStatus('saving')
      clearTimeout(timer.current)
      timer.current = setTimeout(flush, SAVE_DELAY)
    },
    [flush],
  )

  const students = useMemo(
    () => roster.map((r) => ({ id: String(r.enrollmentid), name: r.student.user.fullname })),
    [roster],
  )

  // fall back to the first student when nobody is picked or the picked student left the class
  const studentId = students.some((s) => s.id === pickedId) ? pickedId : (students[0]?.id ?? '')

  const config = book?.config
  const sc = useMemo(() => book?.scores[studentId] || {}, [book, studentId])
  const result = useMemo(
    () => (book ? computeGrade(book, sc, book.extra[studentId] || 0) : null),
    [book, sc, studentId],
  )

  if (status === 'loading') return <div className="gc-card">Loading gradebook...</div>
  if (!book) return <div className="gc-card gc-warn">{message || 'Could not load the gradebook.'}</div>
  if (!students.length) return <div className="gc-card">No enrolled students yet.</div>

  const student = students.find((s) => s.id === studentId)
  const period = config.periods.find((p) => p.id === periodId) || config.periods[0]
  const comps = period ? period.components : []
  const activeComp = comps.find((c) => c.id === form.component) || comps[0]

  // ---------- settings ----------
  const setConfig = (change) => update((b) => ({ ...b, config: { ...b.config, ...change } }))
  const setScale = (key, v) => setConfig({ scale: { ...config.scale, [key]: Number(v) || 0 } })
  const updatePeriod = (pid, change) =>
    setConfig({ periods: config.periods.map((p) => (p.id === pid ? { ...p, ...change } : p)) })

  const updateComp = (pid, cid, change) =>
    updatePeriod(pid, {
      components: config.periods.find((p) => p.id === pid).components.map((c) => (c.id === cid ? { ...c, ...change } : c)),
    })

  const addPeriod = () =>
    setConfig({ periods: [...config.periods, { id: uid(), label: 'New Period', weight: 0, components: [] }] })

  const addComp = (pid) =>
    updatePeriod(pid, {
      components: [
        ...config.periods.find((p) => p.id === pid).components,
        { id: uid(), label: 'New Component', mode: 'points', weight: 0 },
      ],
    })

  const removeComp = (pid, cid) =>
    update((b) => {
      const periods = b.config.periods.map((p) =>
        p.id === pid ? { ...p, components: p.components.filter((c) => c.id !== cid) } : p,
      )
      const ids = b.activities.filter((a) => a.component === cid).map((a) => a.id)
      return dropActivities({ ...b, config: { ...b.config, periods } }, ids)
    })

  const removePeriod = (pid) => {
    if (!window.confirm('Remove this period with all of its items and scores?')) return
    update((b) => {
      const target = b.config.periods.find((p) => p.id === pid)
      const compIds = target.components.map((c) => c.id)
      const ids = b.activities.filter((a) => compIds.includes(a.component)).map((a) => a.id)
      return dropActivities({ ...b, config: { ...b.config, periods: b.config.periods.filter((p) => p.id !== pid) } }, ids)
    })
  }

  const resetAll = () => {
    if (window.confirm('Reset the computation to default? All items and scores will be deleted.')) update(() => EMPTY_BOOK)
  }

  // ---------- items and scores ----------
  const formMax = Number(form.max)
  const formScore = form.score === '' ? null : Number(form.score)
  const previewPercent = formScore !== null && formMax > 0 ? pct(Math.min(formScore, formMax), formMax) : null

  const addActivity = (e) => {
    e.preventDefault()
    if (!activeComp || !form.name.trim() || !(formMax > 0)) return
    const activity = {
      id: uid(),
      component: activeComp.id,
      group: activeComp.mode === 'points' ? form.group.trim() : '',
      name: form.name.trim(),
      max: formMax,
      weight: activeComp.mode === 'weighted' ? 100 : 0, // items share equally until edited
    }
    update((b) => {
      const next = { ...b, activities: [...b.activities, activity] }
      if (formScore !== null && Number.isFinite(formScore)) {
        next.scores = {
          ...b.scores,
          [studentId]: { ...b.scores[studentId], [activity.id]: Math.min(Math.max(formScore, 0), formMax) },
        }
      }
      return next
    })
    setForm({ ...form, name: '', score: '', max: '' })
  }

  const updateActivity = (id, change) =>
    update((b) => ({ ...b, activities: b.activities.map((a) => (a.id === id ? { ...a, ...change } : a)) }))

  const setScore = (actId, value, max) =>
    update((b) => {
      const mine = { ...b.scores[studentId] }
      const n = Number(value)
      if (value === '' || !Number.isFinite(n)) delete mine[actId]
      else mine[actId] = Math.min(Math.max(n, 0), max)
      return { ...b, scores: { ...b.scores, [studentId]: mine } }
    })

  const setExtra = (value) =>
    update((b) => ({ ...b, extra: { ...b.extra, [studentId]: Number(value) || 0 } }))

  const existingGroups = [
    ...new Set(book.activities.filter((a) => a.component === activeComp?.id && a.group).map((a) => a.group)),
  ]
  const periodsTotal = config.periods.reduce((s, p) => s + p.weight, 0)
  const hasItems = book.activities.some((a) => comps.some((c) => c.id === a.component))

  return (
    <div className="gc">
      <div className="gc-top">
        <span className="gc-chip">Current Passing Score: {config.passing}%</span>
        <div className="gc-inline">
          Student
          <StudentPicker students={students} value={studentId} onChange={setPickedId} />
        </div>
        <button type="button" className="gc-btn-ghost" onClick={() => setShowSettings(!showSettings)}>
          {showSettings ? 'Close computation settings' : 'Edit computation'}
        </button>
        <span className={status === 'error' ? 'gc-warn' : 'gc-hint'}>
          {status === 'saving' && 'Saving...'}
          {status === 'saved' && 'All changes saved. Students see them right away.'}
          {status === 'error' && `Not saved: ${message}`}
        </span>
      </div>

      {showSettings && (
        <section className="gc-card gc-settings">
          <h3>Computation settings</h3>
          <div className="gc-set-line">
            <label className="gc-inline">
              Passing %
              <input type="number" min="0" max="100" value={config.passing} onChange={(e) => setConfig({ passing: Number(e.target.value) || 0 })} />
            </label>
            <label className="gc-inline">
              Overall % ×
              <input type="number" step="0.01" value={config.scale.factor} onChange={(e) => setScale('factor', e.target.value)} />
            </label>
            <label className="gc-inline">
              Lowest grade
              <input type="number" step="0.1" value={config.scale.min} onChange={(e) => setScale('min', e.target.value)} />
            </label>
            <label className="gc-inline">
              Highest grade
              <input type="number" step="0.1" value={config.scale.max} onChange={(e) => setScale('max', e.target.value)} />
            </label>
          </div>
          <p className="gc-hint">Official grade = Overall % × multiplier + additional points, kept between the lowest and highest grade.</p>

          {config.periods.map((p) => {
            const w = p.components.reduce((s, c) => s + c.weight, 0)
            return (
              <div key={p.id} className="gc-set-period">
                <div className="gc-set-line">
                  <input className="gc-set-name" value={p.label} onChange={(e) => updatePeriod(p.id, { label: e.target.value })} />
                  <label className="gc-inline">
                    Weight in overall %
                    <input type="number" min="0" value={p.weight} onChange={(e) => updatePeriod(p.id, { weight: Number(e.target.value) || 0 })} />
                  </label>
                  <button type="button" className="x" onClick={() => removePeriod(p.id)} disabled={config.periods.length < 2}>
                    Remove period
                  </button>
                </div>

                {p.components.map((c) => (
                  <div key={c.id} className="gc-set-line gc-set-comp">
                    <input className="gc-set-name" value={c.label} onChange={(e) => updateComp(p.id, c.id, { label: e.target.value })} />
                    <select value={c.mode} onChange={(e) => updateComp(p.id, c.id, { mode: e.target.value })}>
                      <option value="points">Total points (score ÷ over)</option>
                      <option value="weighted">Items with own weight %</option>
                    </select>
                    <label className="gc-inline">
                      Weight %
                      <input type="number" min="0" value={c.weight} onChange={(e) => updateComp(p.id, c.id, { weight: Number(e.target.value) || 0 })} />
                    </label>
                    <button type="button" className="x" onClick={() => removeComp(p.id, c.id)}>
                      ✕
                    </button>
                  </div>
                ))}

                <div className="gc-set-line">
                  <button type="button" className="gc-btn-ghost" onClick={() => addComp(p.id)}>
                    + Add component
                  </button>
                  <span className={w === 100 ? 'gc-ok' : 'gc-warn'}>Components total {w}%</span>
                </div>
              </div>
            )
          })}

          <div className="gc-set-line">
            <button type="button" className="gc-btn-ghost" onClick={addPeriod}>
              + Add period
            </button>
            <span className={periodsTotal === 100 ? 'gc-ok' : 'gc-warn'}>Periods total {periodsTotal}%</span>
            <button type="button" className="x" onClick={resetAll}>
              Reset to default
            </button>
          </div>
        </section>
      )}

      <div className="gc-tabs">
        {config.periods.map((p) => (
          <button key={p.id} type="button" className={period?.id === p.id ? 'on' : ''} onClick={() => setPeriodId(p.id)}>
            {p.label} Period
          </button>
        ))}
      </div>

      {comps.length === 0 ? (
        <section className="gc-card">
          <p className="gc-empty">This period has no components. Open "Edit computation" and add one.</p>
        </section>
      ) : (
        <div className="gc-grid">
          <section className="gc-card">
            <h3>Add quiz / activity / exam item</h3>
            <form onSubmit={addActivity} className="gc-form">
              <select value={activeComp.id} onChange={(e) => setForm({ ...form, component: e.target.value })}>
                {comps.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              {activeComp.mode === 'points' && (
                <>
                  <input list={`gc-groups-${activeComp.id}`} placeholder="Group (Quiz, Seatwork...)" value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })} />
                  <datalist id={`gc-groups-${activeComp.id}`}>
                    {existingGroups.map((g) => (
                      <option key={g} value={g} />
                    ))}
                  </datalist>
                </>
              )}
              <input placeholder="Name (e.g. Roles of PM)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input type="number" min="0" placeholder="Score" value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })} />
              <input type="number" min="1" placeholder="Over (max score)" value={form.max} onChange={(e) => setForm({ ...form, max: e.target.value })} />
              <button type="submit" disabled={!form.name.trim() || !(formMax > 0)}>
                Add
              </button>
            </form>

            <p className="gc-preview">
              {previewPercent === null
                ? 'Type the score and the over to see the percentage.'
                : `${form.score} / ${form.max} = ${fmt(previewPercent)}% (saved for ${student.name})`}
            </p>

            {comps.map((c) => {
              const items = book.activities.filter((a) => a.component === c.id)
              return (
                <div key={c.id} className="gc-group">
                  <div className="gc-group-head">
                    <b>
                      {c.label} ({c.weight}%)
                    </b>
                    {c.mode === 'weighted' && items.length > 0 && <span className="ok">Weight per item →</span>}
                  </div>
                  {items.length === 0 && <p className="gc-empty">No items yet</p>}
                  {groupItems(items).map(([group, list]) => (
                    <div key={group}>
                      {group && <div className="gc-sub">{group}</div>}
                      {list.map((a) => (
                        <div key={a.id} className="gc-row">
                          <span>{a.name}</span>
                          <span>/ {a.max}</span>
                          {c.mode === 'weighted' && (
                            <input className="gc-weight" type="number" min="0" title="Weight of this item" value={a.weight} onChange={(e) => updateActivity(a.id, { weight: Number(e.target.value) || 0 })} />
                          )}
                          <button type="button" className="x" onClick={() => update((b) => dropActivities(b, [a.id]))}>
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )
            })}
          </section>

          <section className="gc-card">
            <h3>Scores — {student.name}</h3>
            {result.periods
              .find((r) => r.period.id === period.id)
              .rows.filter((r) => r.items.length > 0)
              .map(({ comp, items, percent }) => {
                const got = items.reduce((s, a) => s + (Number(sc[a.id]) || 0), 0)
                const max = items.filter((a) => sc[a.id] !== undefined).reduce((s, a) => s + a.max, 0)
                return (
                  <div key={comp.id} className="gc-group">
                    <div className="gc-group-head">
                      <b>{comp.label}</b>
                      <span>
                        {percent === null ? 'Not graded' : comp.mode === 'points' ? `${got} / ${max} (${fmt(percent)}%)` : `${fmt(percent)}%`}
                      </span>
                    </div>
                    {groupItems(items).map(([group, list]) => (
                      <div key={group}>
                        {group && <div className="gc-sub">{group}</div>}
                        {list.map((a) => (
                          <div key={a.id} className="gc-row">
                            <span>{a.name}</span>
                            <input type="number" min="0" max={a.max} value={sc[a.id] ?? ''} onChange={(e) => setScore(a.id, e.target.value, a.max)} />
                            <span>/ {a.max}</span>
                            <span>{sc[a.id] === undefined ? '—' : `${fmt(pct(sc[a.id], a.max))}%`}</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )
              })}
            {!hasItems && <p className="gc-empty">Add items on the left first.</p>}
            <p className="gc-hint">Leave a score empty if it is not graded yet. It will not count as zero.</p>
            <label className="gc-inline gc-extra">
              Additional points
              <input type="number" step="0.1" value={book.extra[studentId] ?? ''} onChange={(e) => setExtra(e.target.value)} />
            </label>
          </section>
        </div>
      )}

      <section className="gc-card">
        <h3>Computation (what the student will see)</h3>
        {result.periods.map(({ period: p, rows, grade }) => (
          <table key={p.id} className="gc-table">
            <thead>
              <tr>
                <th colSpan="3">
                  {p.label} ({rows.map((r) => `${r.comp.weight}% ${r.comp.label}`).join(' + ') || 'no components'})
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ comp, percent }) => (
                <tr key={comp.id}>
                  <td>{comp.label}</td>
                  <td>{percent === null ? 'not graded yet' : `${fmt(percent)} × ${comp.weight}%`}</td>
                  <td>{percent === null ? '—' : `${fmt((percent * comp.weight) / 100)}%`}</td>
                </tr>
              ))}
              <tr className="total">
                <td colSpan="2">{p.label} Grade</td>
                <td>{grade === null ? '—' : `${fmt(grade)}%`}</td>
              </tr>
            </tbody>
          </table>
        ))}

        {!result.weightsOk && <p className="gc-warn">Period weights add up to {periodsTotal}%, not 100%. Fix this in "Edit computation".</p>}

        <div className="gc-final">
          <div>
            <small>Overall: {result.periods.filter((r) => r.grade !== null).map((r) => `${fmt(r.grade)} × ${r.period.weight}%`).join(' + ') || '—'}</small>
            <div className="gc-overall">{result.overall === null ? '—' : `${fmt(result.overall)}%`}</div>
            {result.raw !== null && (
              <small>
                × {config.scale.factor} {result.extra ? `+ ${result.extra} additional` : ''} = {result.raw.toFixed(4)}
              </small>
            )}
          </div>
          <div className="gc-official">
            <small>OFFICIAL GRADE (TRANSMUTED)</small>
            <div className={`gc-big ${result.passed ? 'pass' : 'fail'}`}>{result.official === null ? '—' : result.official.toFixed(1)}</div>
            {result.official !== null && (
              <span className={`gc-badge ${result.passed ? 'pass' : 'fail'}`}>
                {result.complete ? (result.passed ? 'PASSED' : 'FAILED') : result.passed ? 'ON TRACK' : 'AT RISK'}
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

export default GradeComputationTab