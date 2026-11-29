import { useEffect, useRef, useState } from 'react'
import { notifications } from '../api'
import { formatDateTime } from '../shared/format'
import './NotificationBell.css'

function NotificationBell({ user, course, items, open, onOpenChange, onChange }) {
  const [error, setError] = useState('')
  const wrapRef = useRef(null)
  const unread = items.filter((n) => !n.seen).length

  // close when clicking outside of the panel or pressing Esc
  useEffect(() => {
    if (!open) return
    const onPointer = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) onOpenChange(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') onOpenChange(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onOpenChange])

  const markAll = async () => {
    try {
      await notifications.markAllSeen(user.userid, course.coursecode)
      setError('')
      onChange()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="sp-np-wrap" ref={wrapRef}>
      <button
        type="button"
        className="sp-icon-btn"
        aria-label="Notifications"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => onOpenChange(!open)}
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread > 0 && <span className="sp-bell-badge">{unread}</span>}
      </button>

      {open && (
        <div className="sp-np" role="dialog" aria-label="Notifications">
          <div className="sp-np-head">
            <div className="sp-np-title">
              <strong>Notifications</strong>
              <span>{course.title}</span>
            </div>
            <button type="button" className="sp-np-markall" disabled={unread === 0} onClick={markAll}>
              Mark all as read
            </button>
          </div>

          {error && <div className="sp-np-error">{error}</div>}

          {items.length === 0 ? (
            <div className="sp-np-empty">
              <strong>You are all caught up</strong>
              <span>New notifications will show up here.</span>
            </div>
          ) : (
            <ul className="sp-np-list">
              {items.map((n) => (
                <li key={n.notificationid} className={n.seen ? 'sp-np-item' : 'sp-np-item unread'}>
                  <span className="sp-np-dot" />
                  <div className="sp-np-body">
                    <p>{n.message}</p>
                    <span>{formatDateTime(n.createdat)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

export default NotificationBell