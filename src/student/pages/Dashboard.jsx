import { useCallback } from 'react'
import { attendance, enrollments, grades, quizzes } from '../../api'
import { LIVE, useLoad } from '../../shared/useLoad'
import { GRADE_COLUMNS, attendanceStats, finalGrade, fmt, gradeTone, scoreMap } from '../../shared/grades'
import { formatDate, formatDateTime, todayLocal } from '../../shared/format'
import './Pages.css'

function EmptyState({ title, text }) {
  return (
    <div className="sp-empty">
      <span className="sp-empty-icon">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22 12h-6l-2 3h-4l-2-3H2" />
          <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
        </svg>
      </span>
      <strong>{title}</strong>
      <span>{text}</span>
    </div>
  )
}

function Dashboard({ user, course, notes, onNavigate }) {
  const code = course.coursecode
  const loadCount = useCallback(() => enrollments.countByCourse(code), [code])
  const loadAttendance = useCallback(() => attendance.byStudent(user.userid, code), [user.userid, code])
  const loadGrades = useCallback(() => grades.byStudent(user.userid, code), [user.userid, code])
  const loadQuizzes = useCallback(() => quizzes.byStudent(user.userid, code), [user.userid, code])

  const count = useLoad(loadCount, LIVE)
  const att = useLoad(loadAttendance, LIVE)
  const gr = useLoad(loadGrades, LIVE)
  const qz = useLoad(loadQuizzes, LIVE)

  const error = count.error || att.error || gr.error || qz.error
  const classmates = count.data
  const stats = attendanceStats(att.data || [])
  const scores = scoreMap(gr.data || [])
  const final = finalGrade(scores)
  const today = todayLocal()
  const upcoming = (qz.data || []).filter((q) => typeof q.score !== 'number' && q.duedate >= today).slice(0, 3)
  const recent = notes.slice(0, 4)

  const fullName = user?.fullname || user?.username || 'Student'
  const firstName = fullName.split(' ')[0]
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const todayText = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <div className="sp-page">
      <section className="sp-hero">
        <div>
          <h1 className="sp-hero-title">
            {greeting}, {firstName}!
          </h1>
          <p className="sp-hero-sub">Here’s your overview for {course.title}.</p>
        </div>
        <span className="sp-hero-chip">{todayText}</span>
      </section>

      {error && <div className="sp-alert">{error}</div>}

      <section className="sp-stats">
        <article className="sp-card">
          <div className="sp-card-head">
            <h2 className="sp-card-title">My Class</h2>
            <span className="sp-badge sp-badge-blue">{code}</span>
          </div>
          <strong className="sp-subject-name">{course.title}</strong>
          <p className="sp-muted">{course.teacher?.user?.fullname || 'No instructor assigned'}</p>
          <div className="sp-mini-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
            <div className="sp-mini">
              <strong>{course.units}</strong>
              <span>{course.units === 1 ? 'Unit' : 'Units'}</span>
            </div>
            <div className="sp-mini">
              <strong>{classmates ?? '…'}</strong>
              <span>{classmates === 1 ? 'Student' : 'Students'}</span>
            </div>
          </div>
        </article>

        <article className="sp-card">
          <div className="sp-card-head">
            <h2 className="sp-card-title">Attendance Rate</h2>
            <button type="button" className="sp-link" onClick={() => onNavigate('attendance')}>
              View all
            </button>
          </div>
          {stats.rate === null ? (
            <EmptyState title="No attendance yet" text="Your attendance will appear here once it is recorded." />
          ) : (
            <>
              <span className="sp-big">{stats.rate}%</span>
              <div className="sp-progress">
                <span style={{ width: `${stats.rate}%` }} />
              </div>
              <p className="sp-muted sp-mt">
                Present {stats.present} · Late {stats.late} · Absent {stats.absent}
              </p>
            </>
          )}
        </article>

        <article className="sp-card">
          <div className="sp-card-head">
            <h2 className="sp-card-title">Upcoming Quizzes</h2>
            <button type="button" className="sp-link" onClick={() => onNavigate('quizzes')}>
              View all
            </button>
          </div>
          {upcoming.length === 0 ? (
            <EmptyState title="No quizzes yet" text="Quizzes from your teachers will show up here." />
          ) : (
            <div className="sp-list">
              {upcoming.map((q) => (
                <div key={q.quizid} className="sp-row">
                  <div>
                    <span className="sp-row-title">{q.title}</span>
                    <span className="sp-row-sub">Due {formatDate(q.duedate)}</span>
                  </div>
                  <span className="sp-badge sp-badge-blue">{q.totalpoints} pts</span>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>

      <section className="sp-bottom">
        <article className="sp-card">
          <div className="sp-card-head">
            <h2 className="sp-card-title">Grade Summary</h2>
            <button type="button" className="sp-link" onClick={() => onNavigate('grades')}>
              View all
            </button>
          </div>
          {final === null ? (
            <EmptyState title="No grades yet" text="Your grades will appear once your teacher posts them." />
          ) : (
            <>
              <div className="sp-final">
                <span className="sp-big">{fmt(final)}</span>
                <div>
                  <strong>Final grade</strong>
                  <span className="sp-muted">Average of the grades posted so far</span>
                </div>
              </div>
              <div className="sp-items">
                {GRADE_COLUMNS.map((c) => (
                  <div key={c} className="sp-item">
                    <strong>{c}</strong>
                    <span className={`sp-badge sp-badge-${gradeTone(scores[c] ?? null)}`}>{fmt(scores[c])}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </article>

        <article className="sp-card">
          <div className="sp-card-head">
            <h2 className="sp-card-title">Recent Notifications</h2>
            <button type="button" className="sp-link" onClick={() => onNavigate('notifications')}>
              View all
            </button>
          </div>
          {recent.length === 0 ? (
            <EmptyState title="You are all caught up" text="New notifications will show up here." />
          ) : (
            <div className="sp-list">
              {recent.map((n) => (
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
      </section>
    </div>
  )
}

export default Dashboard