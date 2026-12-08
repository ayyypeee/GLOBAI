import { useEffect, useState } from 'react'
import { getUser, setToken, setUnauthorizedHandler } from './api'
import { usePersisted } from './shared/usePersisted'
import './auth/auth.css'
import AdminApp from './admin/AdminApp'
import AdminLogin from './auth/AuthAdminLogin'
import Login from './auth/AuthLogin'
import Register from './auth/AuthRegister'
import StudentApp from './student/StudentApp'
import TeacherApp from './teacher/TeacherApp'

const PORTALS = {
  STUDENT: StudentApp,
  TEACHER: TeacherApp,
  ADMIN: AdminApp,
}

function App() {
  const [view, setView] = useState('login')
  const [user, setUser] = usePersisted('globai-user', null)
  const [notice, setNotice] = useState('')
  const userid = user?.userid

  const logout = () => {
    setToken(null)
    setUser(null)
  }

  // a missing or expired login token sends the person back to the login page
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null)
      setUser(null)
      setView('login')
      setNotice('Your session has ended. Please log in again.')
    })
    return () => setUnauthorizedHandler(null)
  }, [setUser])

  useEffect(() => {
    if (!userid) return
    let cancelled = false
    getUser(userid)
      .then((fresh) => {
        // ignore an odd reply instead of silently signing the person out
        if (!cancelled && fresh && fresh.userid) setUser(fresh)
      })
      .catch((err) => {
        if (!cancelled && err.status === 404) {
          setToken(null)
          setUser(null)
        }
      })
    return () => {
      cancelled = true
    }
  }, [userid, setUser])

  if (user) {
    const Portal = PORTALS[user.role]
    if (Portal) return <Portal user={user} onLogout={logout} />
  }

  if (view === 'register') {
    return (
      <Register
        onBack={() => setView('login')}
        onRegistered={(msg) => {
          setNotice(msg)
          setView('login')
        }}
      />
    )
  }

  if (view === 'admin') {
    return (
      <AdminLogin
        onBack={() => setView('login')}
        onLoginSuccess={(u) => {
          setNotice('')
          setUser(u)
        }}
      />
    )
  }

  return (
    <Login
      notice={notice}
      onLoginSuccess={(u) => {
        setNotice('')
        setUser(u)
      }}
      onGoRegister={() => {
        setNotice('')
        setView('register')
      }}
      onGoAdmin={() => {
        setNotice('')
        setView('admin')
      }}
    />
  )
}

export default App
