import { useCallback, useState } from 'react'
import { formatDate, todayLocal } from '../../shared/format'
import { fmt, pct, uid } from '../../shared/gradebook'
import {
  attemptScore,
  correctAnswerText,
  findAttempt,
  questionMax,
  questionScore,
  quizTotal,
  studentAnswerText,
  useQuizBank,
} from '../../shared/quizBank'
import QuizTaker from './QuizTaker'
import '../../shared/assessments.css'

function Intro({ quiz, onStart, onBack, resuming }) {
  return (
    <div className="as">
      <div>
        <button type="button" className="as-back" onClick={onBack}>
          ← Back to quizzes
        </button>
      </div>
      <section className="as-card" style={{ maxWidth: 640 }}>
        <span className="as-pill as-pill-blue">{quiz.kind}</span>
        <div className="as-head" style={{ margin: '10px 0 14px' }}>
          <h2>{quiz.title}</h2>
        </div>
        {quiz.description && <p style={{ whiteSpace: 'pre-wrap', fontSize: 14.5 }}>{quiz.description}</p>}
        <div className="as-stat">
          <span>Questions</span>
          <b>{quiz.questions.length}</b>
        </div>
        <div className="as-stat">
          <span>Total points</span>
          <b>{fmt(quizTotal(quiz))}</b>
        </div>
        <div className="as-stat">
          <span>Time limit</span>
          <b>{quiz.timeLimit > 0 ? `${quiz.timeLimit} minutes` : 'None'}</b>
        </div>
        <div className="as-stat">
          <span>Attempts</span>
          <b>1</b>
        </div>
        <p className="as-note" style={{ margin: '14px 0' }}>
          {quiz.timeLimit > 0
            ? 'The timer starts when you press the button and keeps running even if you leave the page.'
            : 'Your answers save automatically. You can leave and come back before submitting.'}
        </p>
        <button type="button" className="as-btn" onClick={onStart}>
          {resuming ? 'Resume' : 'Start'} {quiz.kind.toLowerCase()}
        </button>
      </section>
    </div>
  )
}

function ResultView({ quiz, attempt, onBack }) {
  const total = quizTotal(quiz)
  const score = attemptScore(quiz, attempt)
  const percent = pct(score, total)
  const color = percent >= 75 ? 'var(--as-green)' : percent >= 60 ? '#d97706' : 'var(--as-red)'

  return (
    <div className="as">
      <div>
        <button type="button" className="as-back" onClick={onBack}>
          ← Back to quizzes
        </button>
      </div>

      <section className="as-card">
        {quiz.showScore ? (
          <div className="as-result">
            <div className="as-ring" style={{ '--p': Math.round(percent), '--c': color }}>
              <div>
                <div>
                  <strong>{Math.round(percent)}%</strong>
                  <span>
                    {fmt(score)} / {fmt(total)}
                  </span>
                </div>
              </div>
            </div>
            <div className="as-result-info">
              <h3>{quiz.title}</h3>
              <p className="as-note">Submitted {new Date(attempt.submittedAt).toLocaleString()}</p>
              {attempt.feedback && <div className="as-feedback">{attempt.feedback}</div>}
            </div>
          </div>
        ) : (
          <div className="as-hold">
            <strong>Submitted</strong>
            <span className="as-note">
              {quiz.showAnswers
                ? 'Your teacher has not released the score yet. You can review the answers below.'
                : 'Your teacher has not released the results yet. Check back later.'}
            </span>
          </div>
        )}
      </section>

      {quiz.showAnswers && (
        <section className="as-card">
          <h3>Review</h3>
          {quiz.questions.map((q, i) => {
            const got = questionScore(q, attempt)
            const max = questionMax(q)
            const tone = got >= max ? 'right' : got <= 0 ? 'wrong' : 'partial'
            return (
              <div key={q.id} className={`as-review-q ${tone}`}>
                <div className="as-review-top">
                  <p>
                    {i + 1}. {q.text}
                  </p>
                  {quiz.showScore ? (
                    <span className={`as-pill ${tone === 'right' ? 'as-pill-green' : tone === 'wrong' ? 'as-pill-red' : 'as-pill-amber'}`}>
                      {fmt(got)} / {fmt(max)}
                    </span>
                  ) : (
                    <span className={`as-pill ${tone === 'right' ? 'as-pill-green' : tone === 'wrong' ? 'as-pill-red' : 'as-pill-amber'}`}>
                      {tone === 'right' ? 'Correct' : tone === 'wrong' ? 'Incorrect' : 'Partly correct'}
                    </span>
                  )}
                </div>
                <dl className="as-kv">
                  <dt>Your answer</dt>
                  <dd>{studentAnswerText(q, attempt.answers?.[q.id])}</dd>
                  <dt>Correct answer</dt>
                  <dd>{correctAnswerText(q)}</dd>
                </dl>
              </div>
            )
          })}
        </section>
      )}
    </div>
  )
}

function Quizzes({ user, course }) {
  const code = course.coursecode
  const studentId = String(user.userid)
  const [bank, update, { loading, error, flush }] = useQuizBank(code, studentId)
  const [mode, setMode] = useState(null)

  const published = bank.quizzes.filter((q) => q.status === 'published')
  const quiz = published.find((q) => q.id === mode?.id)
  const attempt = quiz ? findAttempt(bank, quiz.id, studentId) : undefined
  const today = todayLocal()

  const start = () => {
    if (!attempt) {
      update((b) => ({
        ...b,
        attempts: [
          ...b.attempts,
          {
            id: uid(),
            quizId: quiz.id,
            studentId,
            studentName: user.fullname || user.username || 'Student',
            startedAt: Date.now(),
            status: 'in_progress',
            answers: {},
            overrides: {},
          },
        ],
      }))
    }
    flush()
    setMode({ name: 'take', id: quiz.id })
  }

  const answer = useCallback(
    (qid, value) =>
      update((b) => ({
        ...b,
        attempts: b.attempts.map((a) =>
          a.quizId === mode?.id && a.studentId === studentId && a.status === 'in_progress'
            ? { ...a, answers: { ...a.answers, [qid]: value } }
            : a,
        ),
      })),
    [update, mode?.id, studentId],
  )

  const submit = useCallback(() => {
    update((b) => ({
      ...b,
      attempts: b.attempts.map((a) =>
        a.quizId === mode?.id && a.studentId === studentId && a.status === 'in_progress'
          ? { ...a, status: 'submitted', submittedAt: Date.now() }
          : a,
      ),
    }))
    flush()
    setMode({ name: 'result', id: mode?.id })
  }, [update, flush, mode?.id, studentId])

  if (quiz && mode.name === 'intro') {
    return <Intro quiz={quiz} resuming={Boolean(attempt)} onStart={start} onBack={() => setMode(null)} />
  }

  if (quiz && attempt && mode.name === 'take' && attempt.status === 'in_progress') {
    return <QuizTaker quiz={quiz} attempt={attempt} onAnswer={answer} onSubmit={submit} onExit={() => setMode(null)} />
  }

  if (quiz && attempt?.status === 'submitted' && (mode.name === 'result' || mode.name === 'take')) {
    return <ResultView quiz={quiz} attempt={attempt} onBack={() => setMode(null)} />
  }

  const rows = published.map((q) => {
    const a = findAttempt(bank, q.id, studentId)
    const closed = !a && q.dueDate && q.dueDate < today
    return { q, a, closed }
  })
  const todo = rows.filter((r) => r.a?.status !== 'submitted' && !r.closed)
  const done = rows.filter((r) => r.a?.status === 'submitted' || r.closed)

  const Card = ({ q, a, closed }) => {
    const submitted = a?.status === 'submitted'
    return (
      <article className="as-quiz">
        <div className="as-quiz-top">
          <span className="as-pill as-pill-blue">{q.kind}</span>
          {submitted ? (
            <span className="as-pill as-pill-green">Completed</span>
          ) : closed ? (
            <span className="as-pill as-pill-gray">Closed</span>
          ) : a ? (
            <span className="as-pill as-pill-amber">In progress</span>
          ) : (
            <span className="as-pill as-pill-blue">New</span>
          )}
        </div>
        <h3>{q.title}</h3>
        <div className="as-quiz-meta">
          <span>{q.questions.length} questions</span>
          <span>{fmt(quizTotal(q))} pts</span>
          <span>{q.dueDate ? `Due ${formatDate(q.dueDate)}` : 'No due date'}</span>
          {q.timeLimit > 0 && <span>{q.timeLimit} min</span>}
        </div>
        {submitted && q.showScore && (
          <strong>
            Score: {fmt(attemptScore(q, a))} / {fmt(quizTotal(q))}
          </strong>
        )}
        {submitted && !q.showScore && <span className="as-note">Score not released yet</span>}
        <div className="as-quiz-actions">
          {submitted ? (
            <button type="button" className="as-btn as-btn-sm" onClick={() => setMode({ name: 'result', id: q.id })}>
              View result
            </button>
          ) : closed ? (
            <span className="as-note">The due date has passed.</span>
          ) : (
            <button type="button" className="as-btn as-btn-sm" onClick={() => setMode({ name: 'intro', id: q.id })}>
              {a ? 'Resume' : 'Open'}
            </button>
          )}
        </div>
      </article>
    )
  }

  return (
    <div className="sp-page">
      <div className="as">
        <div className="as-head">
          <div>
            <h2>Quizzes &amp; Exams</h2>
            <p>{course.title}. New quizzes from your teacher show up here.</p>
          </div>
        </div>

        {error && <div className="as-alert">{error}</div>}

        {loading ? (
          <p className="as-note">Loading quizzes…</p>
        ) : published.length === 0 ? (
          <div className="as-empty">
            <strong>No quizzes yet</strong>
            <span>Quizzes and exams from your teacher will show up here.</span>
          </div>
        ) : (
          <>
            {todo.length > 0 && (
              <>
                <h3 className="sp-section-label">To do</h3>
                <div className="as-grid">
                  {todo.map((r) => (
                    <Card key={r.q.id} {...r} />
                  ))}
                </div>
              </>
            )}
            {done.length > 0 && (
              <>
                <h3 className="sp-section-label">Completed and closed</h3>
                <div className="as-grid">
                  {done.map((r) => (
                    <Card key={r.q.id} {...r} />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default Quizzes