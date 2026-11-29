import { useCallback } from 'react'
import { attendance } from '../../api'
import { LIVE, useLoad } from '../../shared/useLoad'
import { attendanceStats } from '../../shared/grades'
import { formatDate } from '../../shared/format'
import './Pages.css'

const LABELS = {
  PRESENT: { text: 'Present', tone: 'green' },
  LATE: { text: 'Late', tone: 'amber' },
  ABSENT: { text: 'Absent', tone: 'red' },
}

function Attendance({ user, course }) {
  const code = course.coursecode
  const load = useCallback(() => attendance.byStudent(user.userid, code), [user.userid, code])
  const { data, error, loading } = useLoad(load, LIVE)

  const records = [...(data || [])].sort((a, b) => b.sessiondate.localeCompare(a.sessiondate))
  const stats = attendanceStats(records)

  return (
    <div className="sp-page">
      <div className="sp-head">
        <h1>Attendance</h1>
        <p>{course.title}. Late counts as attended.</p>
      </div>

      {error && <div className="sp-alert">{error}</div>}

      <article className="sp-card">
        <div className="sp-split">
          <div className="sp-mini">
            <strong>{stats.rate === null ? '—' : `${stats.rate}%`}</strong>
            <span>Rate</span>
          </div>
          <div className="sp-mini">
            <strong>{stats.present}</strong>
            <span>Present</span>
          </div>
          <div className="sp-mini">
            <strong>{stats.late}</strong>
            <span>Late</span>
          </div>
          <div className="sp-mini">
            <strong>{stats.absent}</strong>
            <span>Absent</span>
          </div>
        </div>

        {loading ? (
          <div className="sp-loading">Loading attendance...</div>
        ) : records.length === 0 ? (
          <div className="sp-empty">
            <strong>No attendance yet</strong>
            <span>Your attendance will appear here once your teacher records it.</span>
          </div>
        ) : (
          <div className="sp-list">
            {records.map((a) => (
              <div key={a.attendanceid} className="sp-row">
                <span className="sp-row-title">{formatDate(a.sessiondate)}</span>
                <span className={`sp-badge sp-badge-${LABELS[a.status].tone}`}>{LABELS[a.status].text}</span>
              </div>
            ))}
          </div>
        )}
      </article>
    </div>
  )
}

export default Attendance