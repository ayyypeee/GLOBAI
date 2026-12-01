import { useEffect, useState } from 'react'
import { courses, enrollments } from '../../api'
import { Modal, Confirm, Field, Alert, PlusIcon } from '../../shared/ui'
import SubjectView from './SubjectView.jsx'
import './ClassCards.css'

// same colors as the student side: a subject code always gets the same gradient
const PALETTES = [
  ['#1e3a8a', '#3b82f6'],
  ['#4338ca', '#818cf8'],
  ['#0f766e', '#2dd4bf'],
  ['#b45309', '#fbbf24'],
  ['#be185d', '#f472b6'],
  ['#0369a1', '#38bdf8'],
]

function gradientFor(code) {
  let hash = 0
  for (const ch of code || '') hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  const [a, b] = PALETTES[hash % PALETTES.length]
  return `linear-gradient(135deg, ${a}, ${b})`
}

function initialsOf(text) {
  const words = (text || '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}

const BLANK = { code: '', title: '', units: '' }

function Classes({ user, openCode, tab, onTab, onOpen, onClose }) {
  const [search, setSearch] = useState('')
  const [list, setList] = useState([])
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [pending, setPending] = useState(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState('')
  const [menuFor, setMenuFor] = useState(null)

  const reload = () => setVersion((v) => v + 1)

  useEffect(() => {
    let cancelled = false
    Promise.all([courses.byTeacher(user.userid), enrollments.byTeacher(user.userid)])
      .then(([c, e]) => {
        if (cancelled) return
        setList(c)
        setRows(e)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user.userid, version])

  // if the open subject was deleted or no longer exists, go back to the list
  useEffect(() => {
    if (!loading && openCode && !list.some((c) => c.coursecode === openCode)) onClose()
  }, [loading, openCode, list, onClose])

  // close the three-dot menu when clicking elsewhere or pressing Esc
  useEffect(() => {
    if (!menuFor) return
    const onPointer = (e) => {
      if (!e.target.closest('.tp-cm-wrap')) setMenuFor(null)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuFor(null)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuFor])

  const set = (key) => (value) => setForm({ ...form, [key]: value })

  const closeForm = () => {
    setForm(null)
    setFormError('')
  }

  const save = async (e) => {
    e.preventDefault()
    setFormError('')
    setBusy(true)
    try {
      const body = { title: form.title.trim(), units: Number(form.units) }
      if (form.code) await courses.update(form.code, body)
      else await courses.create(user.userid, body)
      closeForm()
      reload()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    setBusy(true)
    try {
      await courses.remove(pending.coursecode)
      setPending(null)
      reload()
    } catch (err) {
      setPending(null)
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const copy = async (code) => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(code)
      setTimeout(() => setCopied(''), 1500)
    } catch {
      setCopied('')
    }
  }

  const sizeOf = (code) => rows.filter((r) => r.course.coursecode === code).length
  const query = search.trim().toLowerCase()
  const visible = list.filter(
    (c) => !query || c.title.toLowerCase().includes(query) || c.coursecode.toLowerCase().includes(query),
  )
  const openCourse = list.find((c) => c.coursecode === openCode)

  // a subject is open: show its own dashboard, students, grades, attendance, quizzes, concerns, and reports
  if (openCode && loading) {
    return (
      <div className="tp-page">
        <div className="ui-card">
          <div className="ui-loading">Loading class...</div>
        </div>
      </div>
    )
  }
  if (openCourse) {
    const students = rows
      .filter((r) => r.course.coursecode === openCourse.coursecode)
      .sort((a, b) => a.student.user.fullname.localeCompare(b.student.user.fullname))
    return (
      <SubjectView
        key={openCourse.coursecode}
        course={openCourse}
        roster={students}
        tab={tab}
        onTab={onTab}
        onRosterChange={reload}
      />
    )
  }

  const totalUnits = list.reduce((sum, c) => sum + (Number(c.units) || 0), 0)
  const totalStudents = new Set(
    rows.map((r) => r.student?.studentid ?? r.student?.user?.userid ?? r.student?.user?.fullname),
  ).size
  const firstName = (user?.fullname || user?.username || 'Teacher').split(' ')[0]
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="tp-page tc-page">
      <section className="tc-hero">
        <div>
          <h1>
            {greeting}, {firstName}!
          </h1>
          <p>Pick a class to see its dashboard, students, grades, attendance, and quizzes.</p>
          <div className="tc-stats">
            <span className="tc-stat">
              <strong>{loading ? '–' : list.length}</strong> {list.length === 1 ? 'class' : 'classes'}
            </span>
            <span className="tc-stat">
              <strong>{loading ? '–' : totalStudents}</strong> {totalStudents === 1 ? 'student' : 'students'}
            </span>
            <span className="tc-stat">
              <strong>{loading ? '–' : totalUnits}</strong> total units
            </span>
          </div>
        </div>
        <button type="button" className="tc-btn-light" onClick={() => setForm(BLANK)}>
          <PlusIcon />
          Create subject
        </button>
      </section>

      <div className="tc-section-head">
        <h2>
          My classes
          {!loading && <span className="tc-count">{list.length}</span>}
        </h2>
        <label className="tc-search">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={search}
            placeholder="Search by subject or code"
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <div className="tc-grid">
          {[0, 1, 2].map((n) => (
            <div key={n} className="tc-skel">
              <span className="tc-skel-banner" />
              <span className="tc-skel-line tc-skel-w70" />
              <span className="tc-skel-line tc-skel-w45" />
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="tc-empty">
          <h3>{list.length === 0 ? 'No subjects yet' : 'No matching classes'}</h3>
          <p>{list.length === 0 ? 'Click Create subject to add your first one.' : 'Try a different search.'}</p>
          {list.length === 0 && (
            <button type="button" className="tc-btn-primary" onClick={() => setForm(BLANK)}>
              <PlusIcon />
              Create your first subject
            </button>
          )}
        </div>
      ) : (
        <div className="tc-grid">
          {visible.map((c) => {
            const size = sizeOf(c.coursecode)
            const units = Number(c.units) || 0
            const menuIsOpen = menuFor === c.coursecode
            const gradient = gradientFor(c.coursecode)
            return (
              <div
                key={c.coursecode}
                className={menuIsOpen ? 'tc-card menu-open' : 'tc-card'}
                role="button"
                tabIndex={0}
                onClick={() => onOpen(c.coursecode)}
                onKeyDown={(e) => {
                  if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault()
                    onOpen(c.coursecode)
                  }
                }}
              >
                <div className="tc-head">
                  <span className="tc-banner" style={{ background: gradient }} />
                  <span className="tc-badge" style={{ background: gradient }}>
                    {initialsOf(c.title)}
                  </span>

                  <div className="tc-actions">
                    <div className="tc-codes">
                      <span className="tc-code">{c.coursecode}</span>
                      <button
                        type="button"
                        className="tc-copy"
                        onClick={(e) => {
                          e.stopPropagation()
                          copy(c.coursecode)
                        }}
                      >
                        {copied === c.coursecode ? 'Copied' : 'Copy'}
                      </button>
                    </div>

                    <div className="tp-cm-wrap">
                      <button
                        type="button"
                        className="tp-cm-btn"
                        aria-label={`Options for ${c.title}`}
                        aria-haspopup="menu"
                        aria-expanded={menuIsOpen}
                        onClick={(e) => {
                          e.stopPropagation()
                          setMenuFor(menuIsOpen ? null : c.coursecode)
                        }}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                          <circle cx="12" cy="5" r="1.8" />
                          <circle cx="12" cy="12" r="1.8" />
                          <circle cx="12" cy="19" r="1.8" />
                        </svg>
                      </button>

                      {menuIsOpen && (
                        <div className="tp-cm" role="menu" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            role="menuitem"
                            className="tp-cm-item"
                            onClick={() => {
                              setMenuFor(null)
                              setForm({ code: c.coursecode, title: c.title, units: c.units })
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            className="tp-cm-item danger"
                            onClick={() => {
                              setMenuFor(null)
                              setPending(c)
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="tc-body">
                  <h3 className="tc-title">{c.title}</h3>
                  <p className="tc-students">
                    <span className="tc-students-icon">
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                      </svg>
                    </span>
                    {size} {size === 1 ? 'student' : 'students'}
                  </p>
                </div>

                <div className="tc-foot">
                  <span className="tc-units">
                    {units} {units === 1 ? 'unit' : 'units'}
                  </span>
                  <span className="tc-open">
                    Open class
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {form && (
        <Modal
          title={form.code ? 'Edit subject' : 'Create subject'}
          text={form.code ? `Code ${form.code} stays the same.` : 'A random code is generated for your students to join.'}
          onClose={closeForm}
        >
          <form onSubmit={save}>
            {formError && <Alert>{formError}</Alert>}
            <Field label="Title" value={form.title} placeholder="e.g. Project Management for IT" onChange={set('title')} />
            <Field label="Units" type="number" min={1} max={6} value={form.units} placeholder="3" onChange={set('units')} />
            <div className="ui-actions">
              <button type="button" className="ui-btn ui-btn-ghost" onClick={closeForm}>
                Cancel
              </button>
              <button type="submit" className="ui-btn" disabled={busy}>
                {busy ? 'Saving...' : form.code ? 'Save' : 'Create'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {pending && (
        <Confirm
          title="Delete this subject?"
          text={`${pending.title} and all of its enrollments will be deleted.`}
          label="Delete"
          busy={busy}
          onConfirm={confirmDelete}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  )
}

export default Classes