import { useEffect, useMemo, useState } from 'react'
import { usePersisted } from '../../../shared/usePersisted'
import './GradeComputationTab.css'

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const fmt = (n) => (Math.round(n * 100) / 100).toFixed(2)
const pct = (n, d) => (d > 0 ? (n / d) * 100 : 0)

// mode 'points'   = total score / total max of all items (like Class Standing)
// mode 'weighted' = each item has its own weight % (like an exam with Exam / PPTX / Video)
const DEFAULT_CONFIG = {
  passing: 60,
  scale: { factor: 0.05, min: 1, max: 5 },
  periods: [
    {
      id: 'midterm',
      label: 'Midterm',
      weight: 50,
      components: [
        { id: 'mt-cs', label: 'Class Standing', mode: 'points', weight: 40 },
        { id: 'mt-prelim', label: 'Prelim Exam', mode: 'weighted', weight: 20 },
        { id: 'mt-exam', label: 'Midterm Exam', mode: 'weighted', weight: 40 },
      ],
    },
    {
      id: 'final',
      label: 'Final',
      weight: 50,
      components: [
        { id: 'fn-cs', label: 'Class Standing', mode: 'points', weight: 40 },
        { id: 'fn-prefinal', label: 'Prefinal Exam', mode: 'weighted', weight: 20 },
        { id: 'fn-exam', label: 'Final Exam', mode: 'weighted', weight: 40 },
      ],
    },
  ],
}

const DEFAULT_DATA = { config: DEFAULT_CONFIG, activities: [], scores: {}, extra: {} }

function componentPercent(comp, activities, sc) {
  const items = activities.filter((a) => a.component === comp.id)
  if (comp.mode === 'points') {
    const got = items.reduce((s, a) => s + (Number(sc[a.id]) || 0), 0)
    const max = items.reduce((s, a) => s + a.max, 0)
    return pct(got, max)
  }
  const weighted = items.filter((a) => a.weight > 0)
  const totalW = weighted.reduce((s, a) => s + a.weight, 0)
  if (!totalW) return 0
  return weighted.reduce((s, a) => s + pct(Number(sc[a.id]) || 0, a.max) * a.weight, 0) / totalW
}

function periodResult(period, activities, sc) {
  const rows = period.components.map((c) => ({ comp: c, percent: componentPercent(c, activities, sc) }))
  const totalW = period.components.reduce((s, c) => s + c.weight, 0)
  const grade = totalW ? rows.reduce((s, r) => s + r.percent * r.comp.weight, 0) / totalW : 0
  return { rows, grade, totalW }
}

function groupItems(items) {
  const map = new Map()
  items.forEach((a) => {
    const key = a.group || ''
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(a)
  })
  return [...map.entries()]
}

function GradeComputationTab({ course, roster }) {
  const courseCode = course.coursecode
  const [data, setData] = usePersisted(`globai-gradebook-v2-${courseCode}`, DEFAULT_DATA)
  const [studentId, setStudentId] = useState('')
  const [periodId, setPeriodId] = useState('')
  const [showSettings, setShowSettings] = useState(false)
  const [form, setForm] = useState({ component: '', group: '', name: '', score: '', max: '' })

  const config = data.config
  const students = useMemo(
    () => roster.map((r) => ({ id: String(r.enrollmentid), name: r.student.user.fullname })),
    [roster],
  )

  useEffect(() => {
    if (students.length && !students.some((s) => s.id === studentId)) setStudentId(students[0].id)
  }, [students, studentId])

  const period = config.periods.find((p) => p.id === periodId) || config.periods[0]
  const comps = period ? period.components : []
  const activeComp = comps.find((c) => c.id === form.component) || comps[0]
  const sc = data.scores[studentId] || {}

  const patch = (next) => setData({ ...data, ...next })
  const setConfig = (next) => patch({ config: next })

  // ---------- settings editing ----------
  const setPassing = (v) => setConfig({ ...config, passing: Number(v) || 0 })
  const setScale = (key, v) => setConfig({ ...config, scale: { ...config.scale, [key]: Number(v) || 0 } })

  const updatePeriod = (pid, change) =>
    setConfig({ ...config, periods: config.periods.map((p) => (p.id === pid ? { ...p, ...change } : p)) })

  const addPeriod = () =>
    setConfig({
      ...config,
      periods: [...config.periods, { id: uid(), label: 'New Period', weight: 0, components: [] }],
    })

  const removePeriod = (pid) => {
    const target = config.periods.find((p) => p.id === pid)
    const compIds = target.components.map((c) => c.id)
    setData({
      ...data,
      config: { ...config, periods: config.periods.filter((p) => p.id !== pid) },
      activities: data.activities.filter((a) => !compIds.includes(a.component)),
    })
  }

  const updateComp = (pid, cid, change) =>
    updatePeriod(pid, {
      components: config.periods
        .find((p) => p.id === pid)
        .components.map((c) => (c.id === cid ? { ...c, ...change } : c)),
    })

  const addComp = (pid) =>
    updatePeriod(pid, {
      components: [
        ...config.periods.find((p) => p.id === pid).components,
        { id: uid(), label: 'New Component', mode: 'points', weight: 0 },
      ],
    })

  const removeComp = (pid, cid) =>
    setData({
      ...data,
      config: {
        ...config,
        periods: config.periods.map((p) =>
          p.id === pid ? { ...p, components: p.components.filter((c) => c.id !== cid) } : p,
        ),
      },
      activities: data.activities.filter((a) => a.component !== cid),
    })

  const resetConfig = () => {
    if (window.confirm('Reset computation to default? Items and scores will be cleared.')) setData(DEFAULT_DATA)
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
      // exam items share equally unless the teacher edits their weight in the list
      weight: activeComp.mode === 'weighted' ? 100 : 0,
    }
    const next = { activities: [...data.activities, activity] }
    if (formScore !== null && studentId) {
      next.scores = {
        ...data.scores,
        [studentId]: { ...sc, [activity.id]: Math.min(Math.max(formScore, 0), formMax) },
      }
    }
    patch(next)
    setForm({ ...form, name: '', score: '', max: '' })
  }

  const updateActivity = (id, change) =>
    patch({ activities: data.activities.map((a) => (a.id === id ? { ...a, ...change } : a)) })

  const removeActivity = (id) => patch({ activities: data.activities.filter((a) => a.id !== id) })

  const setScore = (actId, value, max) => {
    const next = { ...sc }
    if (value === '') delete next[actId]
    else next[actId] = Math.min(Math.max(Number(value), 0), max)
    patch({ scores: { ...data.scores, [studentId]: next } })
  }

  const setExtra = (value) => patch({ extra: { ...data.extra, [studentId]: Number(value) || 0 } })

  // ---------- computation ----------
  const result = useMemo(() => {
    const periods = config.periods.map((p) => ({ period: p, ...periodResult(p, data.activities, sc) }))
    const totalW = config.periods.reduce((s, p) => s + p.weight, 0)
    const overall = totalW ? periods.reduce((s, r) => s + r.grade * r.period.weight, 0) / totalW : 0
    const extra = data.extra[studentId] || 0
    const raw = overall * config.scale.factor + extra
    const official = Math.min(Math.max(raw, config.scale.min), config.scale.max)
    return { periods, overall, extra, raw, official, totalW, passed: overall >= config.passing }
  }, [config, data, sc, studentId])

  if (!students.length) return <div className="gc-card">No enrolled students yet.</div>

  const datalistId = `gc-groups-${activeComp?.id}`
  const existingGroups = [
    ...new Set(data.activities.filter((a) => a.component === activeComp?.id && a.group).map((a) => a.group)),
  ]

  return (
    <div className="gc">
      <div className="gc-top">
        <span className="gc-chip">Current Passing Score: {config.passing}%</span>
        <label className="gc-inline">
          Student
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="gc-btn-ghost" onClick={() => setShowSettings(!showSettings)}>
          {showSettings ? 'Close computation settings' : 'Edit computation'}
        </button>
      </div>

      {showSettings && (
        <section className="gc-card gc-settings">
          <h3>Computation settings</h3>

          <div className="gc-set-line">
            <label className="gc-inline">
              Passing %
              <input type="number" min="0" max="100" value={config.passing} onChange={(e) => setPassing(e.target.value)} />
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
          <p className="gc-hint">
            Official grade = Overall % × multiplier + additional points, kept between lowest and highest grade.
          </p>

          {config.periods.map((p) => {
            const w = p.components.reduce((s, c) => s + c.weight, 0)
            return (
              <div key={p.id} className="gc-set-period">
                <div className="gc-set-line">
                  <input
                    className="gc-set-name"
                    value={p.label}
                    onChange={(e) => updatePeriod(p.id, { label: e.target.value })}
                  />
                  <label className="gc-inline">
                    Weight in overall %
                    <input
                      type="number"
                      min="0"
                      value={p.weight}
                      onChange={(e) => updatePeriod(p.id, { weight: Number(e.target.value) || 0 })}
                    />
                  </label>
                  <button type="button" className="x" onClick={() => removePeriod(p.id)} disabled={config.periods.length < 2}>
                    Remove period
                  </button>
                </div>

                {p.components.map((c) => (
                  <div key={c.id} className="gc-set-line gc-set-comp">
                    <input
                      className="gc-set-name"
                      value={c.label}
                      onChange={(e) => updateComp(p.id, c.id, { label: e.target.value })}
                    />
                    <select value={c.mode} onChange={(e) => updateComp(p.id, c.id, { mode: e.target.value })}>
                      <option value="points">Total points (score ÷ over)</option>
                      <option value="weighted">Items with own weight %</option>
                    </select>
                    <label className="gc-inline">
                      Weight %
                      <input
                        type="number"
                        min="0"
                        value={c.weight}
                        onChange={(e) => updateComp(p.id, c.id, { weight: Number(e.target.value) || 0 })}
                      />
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
            <span className={result.totalW === 100 ? 'gc-ok' : 'gc-warn'}>Periods total {result.totalW}%</span>
            <button type="button" className="x" onClick={resetConfig}>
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
              <select value={activeComp?.id} onChange={(e) => setForm({ ...form, component: e.target.value })}>
                {comps.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              {activeComp?.mode === 'points' && (
                <>
                  <input
                    list={datalistId}
                    placeholder="Group (Quiz, Seatwork...)"
                    value={form.group}
                    onChange={(e) => setForm({ ...form, group: e.target.value })}
                  />
                  <datalist id={datalistId}>
                    {existingGroups.map((g) => (
                      <option key={g} value={g} />
                    ))}
                  </datalist>
                </>
              )}
              <input
                placeholder="Name (e.g. Roles of PM)"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <input
                type="number"
                min="0"
                placeholder="Score"
                value={form.score}
                onChange={(e) => setForm({ ...form, score: e.target.value })}
              />
              <input
                type="number"
                min="1"
                placeholder="Over (max score)"
                value={form.max}
                onChange={(e) => setForm({ ...form, max: e.target.value })}
              />
              <button type="submit">Add</button>
            </form>

            <p className="gc-preview">
              {previewPercent === null
                ? 'Type the score and the over to see the percentage.'
                : `${form.score} / ${form.max} = ${fmt(previewPercent)}%`}
              {students.find((s) => s.id === studentId) &&
                ` (saved for ${students.find((s) => s.id === studentId).name})`}
            </p>

            {comps.map((c) => {
              const items = data.activities.filter((a) => a.component === c.id)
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
                            <input
                              className="gc-weight"
                              type="number"
                              min="0"
                              title="Weight of this item"
                              value={a.weight}
                              onChange={(e) => updateActivity(a.id, { weight: Number(e.target.value) || 0 })}
                            />
                          )}
                          <button type="button" className="x" onClick={() => removeActivity(a.id)}>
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
            <h3>Scores — {students.find((s) => s.id === studentId)?.name}</h3>
            {comps.map((c) => {
              const items = data.activities.filter((a) => a.component === c.id)
              if (!items.length) return null
              const got = items.reduce((s, a) => s + (Number(sc[a.id]) || 0), 0)
              const max = items.reduce((s, a) => s + a.max, 0)
              return (
                <div key={c.id} className="gc-group">
                  <div className="gc-group-head">
                    <b>{c.label}</b>
                    <span>
                      {c.mode === 'points'
                        ? `${got} / ${max} (${fmt(pct(got, max))}%)`
                        : `${fmt(componentPercent(c, data.activities, sc))}%`}
                    </span>
                  </div>
                  {groupItems(items).map(([group, list]) => (
                    <div key={group}>
                      {group && <div className="gc-sub">{group}</div>}
                      {list.map((a) => (
                        <div key={a.id} className="gc-row">
                          <span>{a.name}</span>
                          <input
                            type="number"
                            min="0"
                            max={a.max}
                            value={sc[a.id] ?? ''}
                            onChange={(e) => setScore(a.id, e.target.value, a.max)}
                          />
                          <span>/ {a.max}</span>
                          <span>{sc[a.id] === undefined ? '—' : `${fmt(pct(sc[a.id], a.max))}%`}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )
            })}
            {data.activities.every((a) => !comps.some((c) => c.id === a.component)) && (
              <p className="gc-empty">Add items on the left first.</p>
            )}
            <label className="gc-inline gc-extra">
              Additional points
              <input
                type="number"
                step="0.1"
                value={data.extra[studentId] ?? ''}
                onChange={(e) => setExtra(e.target.value)}
              />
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
                  <td>
                    {fmt(percent)} × {comp.weight}%
                  </td>
                  <td>{fmt((percent * comp.weight) / 100)}%</td>
                </tr>
              ))}
              <tr className="total">
                <td colSpan="2">{p.label} Grade</td>
                <td>{fmt(grade)}%</td>
              </tr>
            </tbody>
          </table>
        ))}

        <div className="gc-final">
          <div>
            <small>
              Overall: {result.periods.map((r) => `${fmt(r.grade)} × ${r.period.weight}%`).join(' + ')}
            </small>
            <div className="gc-overall">{fmt(result.overall)}%</div>
            <small>
              × {config.scale.factor} {result.extra ? `+ ${result.extra} additional` : ''} = {result.raw.toFixed(4)}
            </small>
          </div>
          <div className="gc-official">
            <small>OFFICIAL GRADE (TRANSMUTED)</small>
            <div className={`gc-big ${result.passed ? 'pass' : 'fail'}`}>{result.official.toFixed(1)}</div>
            <span className={`gc-badge ${result.passed ? 'pass' : 'fail'}`}>
              {result.passed ? 'PASSED' : 'FAILED'}
            </span>
          </div>
        </div>
      </section>
    </div>
  )
}

export default GradeComputationTab