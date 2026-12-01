import { useCallback } from 'react'
import { attendance, concerns, grades } from '../../../api'
import { useLoad } from '../../../shared/useLoad'
import { Alert, Empty } from '../../../shared/ui'
import { attendanceStats, finalGrade, fmt, gradeTone } from '../../../shared/grades'
import { formatDateTime, lastFirst } from '../../../shared/format'

function Stat({ label, value, note, tone, onClick }) {
  const body = (
    <>
      <span className="tp-sd-label">{label}</span>
      <strong className={tone ? `tp-sd-value tp-sd-${tone}` : 'tp-sd-value'}>{value}</strong>
      <span className="tp-sd-note">{note}</span>
    </>
  )
  if (onClick) {
    return (
      <button type="button" className="ui-card tp-sd-stat tp-sd-stat-link" onClick={onClick}>
        {body}
      </button>
    )
  }
  return <div className="ui-card tp-sd-stat">{body}</div>
}

function DashboardTab({ course, roster, onGo }) {
  const code = course.coursecode
  const loadGrades = useCallback(() => grades.byCourse(code), [code])
  const loadAttendance = useCallback(() => attendance.byCourse(code), [code])
  const loadConcerns = useCallback(() => concerns.byCourse(code), [code])
  const g = useLoad(loadGrades)
  const a = useLoad(loadAttendance)
  const c = useLoad(loadConcerns)

  const loading = g.loading || a.loading || c.loading
  const error = g.error || a.error || c.error

  const scoresBy = {}
  ;(g.data || []).forEach((x) => {
    if (typeof x.score !== 'number') return
    scoresBy[x.enrollmentid] = { ...scoresBy[x.enrollmentid], [x.category]: x.score }
  })
  const records = a.data || []
  const concernList = c.data || []

  const finals = roster.map((r) => finalGrade(scoresBy[r.enrollmentid] || {}))
  const graded = finals.filter((v) => v !== null)
  const average = graded.length ? graded.reduce((sum, v) => sum + v, 0) / graded.length : null
  const stats = attendanceStats(records)
  const open = concernList.filter((x) => x.status === 'OPEN')
  const recent = [...concernList].sort((x, y) => y.concernid - x.concernid).slice(0, 4)

  const risk = roster
    .map((r, i) => {
      const grade = finals[i]
      const mine = attendanceStats(records.filter((x) => x.enrollmentid === r.enrollmentid))
      const reasons = []
      if (grade !== null && grade < 75) reasons.push({ label: 'Low grade', cls: 'tp-badge-red' })
      if (mine.rate !== null && mine.rate < 80) reasons.push({ label: 'Low attendance', cls: 'tp-badge-amber' })
      return { r, grade, rate: mine.rate, reasons }
    })
    .filter((x) => x.reasons.length > 0)

  const show = (value) => (loading ? '…' : value)

  return (
    <>
      {error && <Alert>{error}</Alert>}

      <div className="tp-sd-stats">
        <Stat
          label="Students"
          value={roster.length}
          note="View enrolled students"
          onClick={() => onGo('students')}
        />
        <Stat
          label="Class average"
          value={show(average === null ? '—' : `${fmt(average)}%`)}
          tone={loading ? '' : gradeTone(average)}
          note={graded.length ? `${graded.length} of ${roster.length} students graded` : 'No grades yet'}
        />
        <Stat
          label="Attendance rate"
          value={show(stats.rate === null ? '—' : `${stats.rate}%`)}
          note={stats.total ? `${stats.total} marks recorded` : 'No attendance yet'}
        />
        <Stat
          label="Open concerns"
          value={show(open.length)}
          note={open.length ? 'Awaiting your reply' : 'All clear'}
          onClick={() => onGo('concerns')}
        />
      </div>

      <div className="tp-sd-two">
        <section className="ui-card">
          <div className="tp-sd-head">
            <h2>Students at risk</h2>
            {risk.length > 0 && <span className="tp-badge tp-badge-red">{risk.length} flagged</span>}
          </div>
          {loading ? (
            <div className="ui-loading">Loading...</div>
          ) : risk.length === 0 ? (
            <Empty
              title="No students at risk"
              text="Students with a grade under 75 or attendance under 80% will show up here."
            />
          ) : (
            <ul className="tp-sd-list">
              {risk.map(({ r, grade, rate, reasons }) => (
                <li key={r.enrollmentid}>
                  <div>
                    <strong>{lastFirst(r.student.user.fullname)}</strong>
                    <span>
                      Grade {grade === null ? '—' : `${fmt(grade)}%`} · Attendance {rate === null ? '—' : `${rate}%`}
                    </span>
                  </div>
                  <div className="tp-sd-tags">
                    {reasons.map((x) => (
                      <span key={x.label} className={`tp-badge ${x.cls}`}>
                        {x.label}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ui-card">
          <div className="tp-sd-head">
            <h2>Recent concerns</h2>
            <button type="button" className="tp-sd-link" onClick={() => onGo('concerns')}>
              View all
            </button>
          </div>
          {loading ? (
            <div className="ui-loading">Loading...</div>
          ) : recent.length === 0 ? (
            <Empty title="No grade concerns" text="Concerns from students in this subject will show up here." />
          ) : (
            <ul className="tp-sd-list">
              {recent.map((x) => (
                <li key={x.concernid}>
                  <div>
                    <strong>{x.studentname}</strong>
                    <span>
                      {x.gradeitem} · {formatDateTime(x.datecreated)}
                    </span>
                  </div>
                  <span className={x.status === 'OPEN' ? 'tp-pill tp-pill-open' : 'tp-pill tp-pill-done'}>
                    {x.status === 'OPEN' ? 'Open' : 'Resolved'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}

export default DashboardTab