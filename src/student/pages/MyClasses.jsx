import { useEffect, useRef, useState } from 'react'
import { enrollments } from '../../api'
import { BrandMark } from '../../auth/AuthLayout'
import { Modal, Field, Alert, PlusIcon } from '../../shared/ui'
import './MyClasses.css'

const PALETTES = [
  ['#1e3a8a', '#3b82f6'],
  ['#4338ca', '#818cf8'],
  ['#0f766e', '#2dd4bf'],
  ['#b45309', '#fbbf24'],
  ['#be185d', '#f472b6'],
  ['#0369a1', '#38bdf8'],
]

// every subject gets its own color, always the same one for the same code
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

function MyClasses({ user, onOpen, onLogout }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [joining, setJoining] = useState(false)
  const [code, setCode] = useState('')
  const [joinError, setJoinError] = useState('')
  const [busy, setBusy] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  const fullName = user?.fullname || user?.username || 'Student'
  const firstName = fullName.split(' ')[0]
  const initials = initialsOf(fullName)

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  useEffect(() => {
    let cancelled = false
    enrollments
      .byStudent(user.userid)
      .then((list) => {
        if (cancelled) return
        setItems(list)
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
  }, [user.userid])

  // close the profile menu when clicking outside of it or pressing Esc
  useEffect(() => {
    if (!menuOpen) return
    const onPointer = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const closeJoin = () => {
    setCode('')
    setJoinError('')
    setJoining(false)
  }

  const join = async (e) => {
    e.preventDefault()
    setJoinError('')
    setBusy(true)
    try {
      const created = await enrollments.join(user.userid, code.trim())
      onOpen(created.course)
    } catch (err) {
      setJoinError(err.message)
      setBusy(false)
    }
  }

  const totalUnits = items.reduce((sum, item) => sum + (Number(item.course.units) || 0), 0)
  const q = query.trim().toLowerCase()
  const visible = items.filter(
    (item) =>
      !q ||
      item.course.title.toLowerCase().includes(q) ||
      (item.course.teacher?.user?.fullname || '').toLowerCase().includes(q),
  )

  return (
    <div className="mc-page">
      <header className="mc-top">
        <div className="mc-top-inner">
          <div className="mc-brand">
            <BrandMark size={36} />
            <span>Academiko</span>
          </div>

          <div className="mc-profile" ref={menuRef}>
            <button
              type="button"
              className={menuOpen ? 'mc-profile-btn open' : 'mc-profile-btn'}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <span className="mc-avatar">{initials}</span>
              <span className="mc-user-text">
                <strong>{fullName}</strong>
                <span>Student</span>
              </span>
              <svg
                className="mc-chevron"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {menuOpen && (
              <div className="mc-menu" role="menu">
                <div className="mc-menu-head">
                  <strong>{fullName}</strong>
                  <span>{user?.email || 'Student account'}</span>
                </div>
                <button type="button" role="menuitem" className="mc-menu-item" onClick={onLogout}>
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
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <path d="m16 17 5-5-5-5M21 12H9" />
                  </svg>
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mc-wrap mc-main">
        <section className="mc-hero">
          <div>
            <h1>
              {greeting}, {firstName}!
            </h1>
            <p>Pick a class to see your grades, attendance, and quizzes.</p>
            <div className="mc-stats">
              <span className="mc-stat">
                <strong>{loading ? '–' : items.length}</strong> {items.length === 1 ? 'class' : 'classes'}
              </span>
              <span className="mc-stat">
                <strong>{loading ? '–' : totalUnits}</strong> total units
              </span>
            </div>
          </div>
          <button type="button" className="mc-btn-light" onClick={() => setJoining(true)}>
            <PlusIcon />
            Join class
          </button>
        </section>

        <div className="mc-section-head">
          <h2>
            My classes
            {!loading && <span className="mc-count">{items.length}</span>}
          </h2>
          <label className="mc-search">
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
              value={query}
              placeholder="Search by subject or teacher"
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>

        {error && <Alert>{error}</Alert>}

        {loading ? (
          <div className="mc-grid">
            {[0, 1, 2].map((n) => (
              <div key={n} className="mc-skel">
                <span className="mc-skel-banner" />
                <span className="mc-skel-line mc-skel-w70" />
                <span className="mc-skel-line mc-skel-w45" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="mc-empty">
            <span className="mc-empty-icon">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            </span>
            <h3>You have not joined any class yet</h3>
            <p>Ask your teacher for the subject code, then join to see it here.</p>
            <button type="button" className="mc-btn-primary" onClick={() => setJoining(true)}>
              <PlusIcon />
              Join your first class
            </button>
          </div>
        ) : visible.length === 0 ? (
          <div className="mc-empty">
            <h3>No matching classes</h3>
            <p>Try a different subject name or teacher.</p>
          </div>
        ) : (
          <div className="mc-grid">
            {visible.map((item) => {
              const gradient = gradientFor(item.course.coursecode)
              const units = Number(item.course.units) || 0
              const teacher = item.course.teacher?.user?.fullname
              return (
                <button
                  key={item.enrollmentid}
                  type="button"
                  className="mc-card"
                  onClick={() => onOpen(item.course)}
                >
                  <span className="mc-card-banner" style={{ background: gradient }}>
                    <span className="mc-card-badge" style={{ background: gradient }}>
                      {initialsOf(item.course.title)}
                    </span>
                  </span>

                  <span className="mc-card-body">
                    <span className="mc-card-title">{item.course.title}</span>
                    <span className="mc-card-teacher">
                      <span className="mc-card-teacher-avatar">{initialsOf(teacher || '?')}</span>
                      {teacher || 'No teacher assigned'}
                    </span>
                  </span>

                  <span className="mc-card-foot">
                    <span className="mc-card-units">
                      {units} {units === 1 ? 'unit' : 'units'}
                    </span>
                    <span className="mc-card-open">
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
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </main>

      {joining && (
        <Modal title="Join class" text="Enter the subject code given by your teacher." onClose={closeJoin}>
          <form onSubmit={join}>
            {joinError && <Alert>{joinError}</Alert>}
            <Field
              label="Subject code"
              value={code}
              placeholder="e.g. 4K9XQ2"
              onChange={(value) => setCode(value.toUpperCase())}
            />
            <div className="ui-actions">
              <button type="button" className="ui-btn ui-btn-ghost" onClick={closeJoin}>
                Cancel
              </button>
              <button type="submit" className="ui-btn" disabled={busy}>
                {busy ? 'Joining...' : 'Join'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

export default MyClasses