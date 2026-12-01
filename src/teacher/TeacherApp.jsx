import { useEffect, useRef, useState } from 'react'
import { usePersisted } from '../shared/usePersisted'
import './teacher.css'
import './teacher-extra.css'
import Classes from './pages/Classes'

import { BrandMark } from '../auth/AuthLayout'

const ICONS = {
  classes: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  user: (
    <>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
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

// the sidebar only shows after a class is opened
const CLASS_NAV = [
  { key: 'dashboard', label: 'Dashboard', icon: 'grid' },
  { key: 'students', label: 'Students', icon: 'user' },
  { key: 'gradebook', label: 'Gradebook', icon: 'book' },
  { key: 'attendance', label: 'Attendance', icon: 'calendar' },
  { key: 'quizzes', label: 'Quiz Manager', icon: 'file' },
  { key: 'concerns', label: 'Grade Concerns', icon: 'message' },
  { key: 'reports', label: 'Reports', icon: 'chart' },
]

function TeacherApp({ user, onLogout }) {
  const [openCode, setOpenCode] = usePersisted(`globai-teacher-class-${user?.userid}`, null)
  const [tab, setTab] = useState('dashboard')
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const profileRef = useRef(null)

  // no class open = the class list only (no sidebar); a class open = sidebar + that class's pages
  const inClass = Boolean(openCode)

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

  const fullName = user?.fullname || user?.username || 'Teacher'
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

  const openClass = (code) => {
    setTab('dashboard')
    setOpenCode(code)
  }
  const closeClass = () => {
    setMenuOpen(false)
    setOpenCode(null)
  }
  const go = (key) => {
    setProfileOpen(false)
    setMenuOpen(false)
    if (key === 'classes') closeClass()
    else setTab(key)
  }
  const logout = () => {
    setOpenCode(null)
    setTab('dashboard')
    onLogout()
  }

  return (
    <div className={inClass ? 'teacher-portal' : 'teacher-portal tp-standalone'}>
      {inClass && <div className={menuOpen ? 'tp-overlay show' : 'tp-overlay'} onClick={() => setMenuOpen(false)} />}

      {inClass && (
        <aside className={menuOpen ? 'tp-sidebar open' : 'tp-sidebar'}>
          <div className="tp-brand">
            <BrandMark size={40} />
            <div>
              Academiko
              <small>Teacher Portal</small>
            </div>
          </div>

          <nav className="tp-nav">
            <button type="button" className="tp-nav-btn" onClick={() => go('classes')}>
              <Icon name="classes" />
              <span>My Classes</span>
            </button>
            {CLASS_NAV.map((item) => (
              <button
                key={item.key}
                type="button"
                className={tab === item.key ? 'tp-nav-btn active' : 'tp-nav-btn'}
                onClick={() => go(item.key)}
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>
      )}

      <div className="tp-main">
        <header className="tp-topbar">
          {inClass ? (
            <button type="button" className="tp-menu-btn" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
              <Icon name="menu" size={20} />
            </button>
          ) : (
            <div className="tc-brand">
              <BrandMark size={36} />
              <span>Academiko</span>
            </div>
          )}

          <div className="tp-top-right">
            <div className="tp-profile-wrap" ref={profileRef}>
              <button
                type="button"
                className={profileOpen ? 'tp-profile-btn open' : 'tp-profile-btn'}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen(!profileOpen)}
              >
                <span className="tp-avatar">{initials || 'T'}</span>
                <span className="tp-profile-text">
                  <strong>{fullName}</strong>
                  <span>Teacher</span>
                </span>
                <span className="tp-profile-chevron">
                  <Icon name="chevron" size={16} />
                </span>
              </button>

              {profileOpen && (
                <div className="tp-menu" role="menu">
                  <div className="tp-menu-head">
                    <strong>{fullName}</strong>
                    <span>{user?.email || 'Teacher account'}</span>
                  </div>
                  <button type="button" role="menuitem" className="tp-menu-item" onClick={logout}>
                    <Icon name="logout" size={16} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="tp-content">
          <Classes
            user={user}
            openCode={openCode}
            tab={tab}
            onTab={setTab}
            onOpen={openClass}
            onClose={closeClass}
          />
        </main>
      </div>
    </div>
  )
}

export default TeacherApp