import { useCallback } from 'react'
import { grades } from '../../api'
import { LIVE, useLoad } from '../../shared/useLoad'
import { GRADE_COLUMNS, finalGrade, fmt, gradeTone, scoreMap } from '../../shared/grades'
import './Pages.css'

function Grades({ user, course, onNavigate }) {
  const code = course.coursecode
  const load = useCallback(() => grades.byStudent(user.userid, code), [user.userid, code])
  const { data, error, loading } = useLoad(load, LIVE)

  const scores = scoreMap(data || [])
  const final = finalGrade(scores)
  const tone = gradeTone(final)

  return (
    <div className="sp-page">
      <div className="sp-head">
        <h1>My Grades</h1>
        <p>{course.title}. Updates appear as soon as your teacher posts them.</p>
      </div>

      {error && <div className="sp-alert">{error}</div>}

      <article className="sp-card">
        <div className="sp-final">
          <span className="sp-big">{loading ? '…' : fmt(final)}</span>
          <div>
            <strong>Final grade</strong>
            <span className="sp-muted">Average of the grades posted so far</span>
          </div>
          {final !== null && (
            <span className={`sp-badge sp-badge-${tone}`}>{final >= 75 ? 'Passing' : 'Below passing'}</span>
          )}
        </div>

        <div className="sp-items">
          {GRADE_COLUMNS.map((c) => {
            const value = scores[c]
            return (
              <div key={c} className="sp-item">
                <div>
                  <strong>{c}</strong>
                  <span>{value === undefined ? 'Not graded yet' : 'Posted by your teacher'}</span>
                </div>
                <span className={`sp-badge sp-badge-${gradeTone(value ?? null)}`}>{fmt(value)}</span>
                <div className="sp-progress sp-progress-sm">
                  <span style={{ width: `${Math.min(100, value ?? 0)}%` }} />
                </div>
              </div>
            )
          })}
        </div>

        <p className="sp-muted sp-mt">
          Something look wrong?{' '}
          <button type="button" className="sp-link" onClick={() => onNavigate('concerns')}>
            Send a grade concern
          </button>
        </p>
      </article>
    </div>
  )
}

export default Grades