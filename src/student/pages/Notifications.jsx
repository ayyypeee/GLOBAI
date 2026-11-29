import { useState } from 'react'
import { notifications } from '../../api'
import { formatDateTime } from '../../shared/format'
import './Pages.css'

function Notifications({ user, course, items, onChange }) {
  const [error, setError] = useState('')
  const unread = items.filter((n) => !n.seen).length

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
    <div className="sp-page">
      <div className="sp-head">
        <h1>Notifications</h1>
        <p>{course.title}. Attendance, grades, quizzes and replies to your concerns.</p>
      </div>

      {error && <div className="sp-alert">{error}</div>}

      <article className="sp-card">
        <div className="sp-note-actions">
          <button type="button" className="ui-btn ui-btn-sm ui-btn-ghost" disabled={unread === 0} onClick={markAll}>
            Mark all as read
          </button>
        </div>

        {items.length === 0 ? (
          <div className="sp-empty">
            <strong>You are all caught up</strong>
            <span>New notifications will show up here.</span>
          </div>
        ) : (
          <div className="sp-list">
            {items.map((n) => (
              <div key={n.notificationid} className={n.seen ? 'sp-note' : 'sp-note unread'}>
                <span className="sp-note-dot" />
                <div className="sp-note-body">
                  <span className="sp-row-title">{n.message}</span>
                  <span className="sp-row-time">{formatDateTime(n.createdat)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </article>
    </div>
  )
}

export default Notifications