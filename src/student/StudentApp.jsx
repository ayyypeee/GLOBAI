import { useCallback, useEffect, useRef, useState } from 'react'
import { enrollments, notifications } from '../api'
import { usePersisted } from '../shared/usePersisted'
import { LIVE, useLoad } from '../shared/useLoad'
import './student.css'
import Dashboard from './pages/Dashboard'
import MyClasses from './pages/MyClasses'
import Grades from './pages/Grades'
import Attendance from './pages/Attendance'
import Quizzes from './pages/Quizzes'
import Concerns from './pages/Concerns'
import Notifications from './pages/Notifications'
import { BrandMark } from '../auth/AuthLayout'

const ICONS = {
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  book: (
    <>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  file: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M9 13h6M9 17h4" />
    </>
  ),
  message: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  bell: (
    <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </>
  ),
  chart: (
    <>
      <path d="M3 3v18h18" />
      <path d="m7 15 4-4 3 3 5-6" />
    </>
  ),
  logout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5M21 12H9" />
    </>
  ),
  chevron: <path d="m6 9 6 6 6-6" />,
  search: (
    <>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </>
  ),
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
}

function Icon({ name, size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONS[name]}
    </svg>
  )
}

const NAV = [
  { key: 'classes', label: 'My Classes', icon: 'users' },
  { key: 'dashboard', label: 'Dashboard', icon: 'grid' },
  { key: 'grades', label: 'My Grades', icon: 'book' },
  { key: 'attendance', label: 'Attendance', icon: 'calendar' },
  { key: 'quizzes', label: 'Quizzes', icon: 'file' },
  { key: 'concerns', label: 'Grade Concerns', icon: 'message' },
  { key: 'notifications', label: 'Notifications', icon: 'bell' },
  { key: 'reports', label: 'Reports', icon: 'chart' },
]

function ComingSoon({ title }) {
  return (
    <div className="sp-page">
      <div className="sp-card sp-soon">
        <div className="sp-soon-icon">
          <Icon name="grid" size={26} />
        </div>
        <h2 className="sp-soon-title">{title}</h2>
        <p className="sp-soon-text">This page is coming soon.</p>
      </div>
    </div>
  )
}

function StudentApp({ user, onLogout }) {
  const [active, setActive] = usePersisted(`globai-student-tab-${user?.userid}`, 'dashboard')
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [stored, setCourse] = usePersisted(`globai-student-class-${user?.userid}`, null)
  const profileRef = useRef(null)

  const course = stored && stored.coursecode ? stored : null
  const code = course?.coursecode

  const loadNotes = useCallback(
    () => (code ? notifications.byUser(user.userid, code) : Promise.resolve([])),
    [user.userid, code],
  )
  const { data: noteData, reload: reloadNotes } = useLoad(loadNotes, LIVE)
  const notes = noteData || []

  useEffect(() => {
    if (!code) return
    let cancelled = false
    enrollments
      .byStudent(user.userid)
      .then((list) => {
        if (!cancelled && !list.some((e) => e.course.coursecode === code)) setCourse(null)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [code, user.userid, setCourse])

  // close the profile menu when clicking outside of it or pressing Esc
  useEffect(() => {
    if (!profileOpen) return
    const onPointer = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setProfileOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [profileOpen])

  const fullName = user?.fullname || user?.username || 'Student'
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')
  const unread = notes.filter((n) => !n.seen).length

  const go = (key) => {
    setProfileOpen(false)
    if (key === 'classes') {
      setCourse(null)
      setActive('dashboard')
      setMenuOpen(false)
      return
    }
    setActive(key)
    setMenuOpen(false)
  }

  const logout = () => {
    setCourse(null)
    setActive('dashboard')
    onLogout()
  }

  const open = (picked) => {
    setActive('dashboard')
    setCourse(picked)
  }

  if (!course) {
    return <MyClasses user={user} onOpen={open} onLogout={logout} />
  }

  return (
    <div className="student-portal">
      <div className={menuOpen ? 'sp-overlay show' : 'sp-overlay'} onClick={() => setMenuOpen(false)} />

      <aside className={menuOpen ? 'sp-sidebar open' : 'sp-sidebar'}>
        <div className="sp-brand">
          <BrandMark size={40} />
          <div>
            Academiko
            <small>Student Portal</small>
          </div>
        </div>

        <nav className="sp-nav">
          {NAV.map((item) => (
            <button
              key={item.key}
              type="button"
              className={active === item.key ? 'sp-nav-btn active' : 'sp-nav-btn'}
              onClick={() => go(item.key)}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.key === 'notifications' && unread > 0 && <em className="sp-nav-badge">{unread}</em>}
            </button>
          ))}
        </nav>
      </aside>

      <div className="sp-main">
        <header className="sp-topbar">
          <button type="button" className="sp-menu-btn" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
            <Icon name="menu" size={20} />
          </button>

          <div className="sp-search">
            <Icon name="search" size={16} />
            <input
              type="text"
              value={search}
              placeholder="Search subjects, quizzes, notifications..."
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="sp-top-right">
            <button
              type="button"
              className="sp-icon-btn"
              aria-label="Notifications"
              onClick={() => go('notifications')}
            >
              <Icon name="bell" size={19} />
              {unread > 0 && <span className="sp-bell-badge">{unread}</span>}
            </button>

            <div className="sp-profile-wrap" ref={profileRef}>
              <button
                type="button"
                className={profileOpen ? 'sp-profile-btn open' : 'sp-profile-btn'}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen(!profileOpen)}
              >
                <span className="sp-avatar">{initials || 'S'}</span>
                <span className="sp-profile-text">
                  <strong>{fullName}</strong>
                  <span>{course.title}</span>
                </span>
                <span className="sp-profile-chevron">
                  <Icon name="chevron" size={16} />
                </span>
              </button>

              {profileOpen && (
                <div className="sp-menu" role="menu">
                  <div className="sp-menu-head">
                    <strong>{fullName}</strong>
                    <span>{user?.email || 'Student account'}</span>
                  </div>
                  <button type="button" role="menuitem" className="sp-menu-item" onClick={logout}>
                    <Icon name="logout" size={16} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="sp-content">
          {active === 'dashboard' && <Dashboard user={user} course={course} notes={notes} onNavigate={go} />}
          {active === 'grades' && <Grades user={user} course={course} onNavigate={go} />}
          {active === 'attendance' && <Attendance user={user} course={course} />}
          {active === 'quizzes' && <Quizzes user={user} course={course} />}
          {active === 'concerns' && <Concerns user={user} course={course} />}
          {active === 'notifications' && (
            <Notifications user={user} course={course} items={notes} onChange={reloadNotes} />
          )}
          {active === 'reports' && <ComingSoon title="Reports" />}
        </main>
      </div>
    </div>
  )
}

export default StudentApp