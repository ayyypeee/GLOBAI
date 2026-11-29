import { useCallback } from 'react'
import { quizzes } from '../../api'
import { LIVE, useLoad } from '../../shared/useLoad'
import { fmt } from '../../shared/grades'
import { formatDate, todayLocal } from '../../shared/format'
import './Pages.css'

function QuizRow({ quiz }) {
  const graded = typeof quiz.score === 'number'
  const percent = graded ? (quiz.score / quiz.totalpoints) * 100 : 0
  const tone = percent >= 75 ? 'green' : percent >= 60 ? 'amber' : 'red'
  const overdue = !graded && quiz.duedate < todayLocal()

  return (
    <div className="sp-row">
      <div>
        <span className="sp-row-title">{quiz.title}</span>
        <span className="sp-row-sub">
          Due {formatDate(quiz.duedate)} · {quiz.totalpoints} points
        </span>
      </div>
      {graded ? (
        <span className={`sp-badge sp-badge-${tone}`}>
          {fmt(quiz.score)}/{quiz.totalpoints}
        </span>
      ) : (
        <span className={overdue ? 'sp-badge sp-badge-gray' : 'sp-badge sp-badge-blue'}>
          {overdue ? 'Awaiting score' : 'Upcoming'}
        </span>
      )}
    </div>
  )
}

function Quizzes({ user, course }) {
  const code = course.coursecode
  const load = useCallback(() => quizzes.byStudent(user.userid, code), [user.userid, code])
  const { data, error, loading } = useLoad(load, LIVE)

  const list = data || []
  const today = todayLocal()
  const upcoming = list.filter((q) => typeof q.score !== 'number' && q.duedate >= today)
  const past = list.filter((q) => !upcoming.includes(q)).reverse()

  return (
    <div className="sp-page">
      <div className="sp-head">
        <h1>Quizzes</h1>
        <p>{course.title}. New quizzes and scores show up here automatically.</p>
      </div>

      {error && <div className="sp-alert">{error}</div>}

      <article className="sp-card">
        {loading ? (
          <div className="sp-loading">Loading quizzes...</div>
        ) : list.length === 0 ? (
          <div className="sp-empty">
            <strong>No quizzes yet</strong>
            <span>Quizzes from your teacher will show up here.</span>
          </div>
        ) : (
          <>
            {upcoming.length > 0 && (
              <>
                <h3 className="sp-section-label">Upcoming</h3>
                <div className="sp-list">
                  {upcoming.map((q) => (
                    <QuizRow key={q.quizid} quiz={q} />
                  ))}
                </div>
              </>
            )}
            {past.length > 0 && (
              <>
                <h3 className="sp-section-label">Scored and past</h3>
                <div className="sp-list">
                  {past.map((q) => (
                    <QuizRow key={q.quizid} quiz={q} />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </article>
    </div>
  )
}

export default Quizzes