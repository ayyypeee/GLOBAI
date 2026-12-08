import { useState } from 'react'
import { Confirm } from '../../../shared/ui'
import { formatDate } from '../../../shared/format'
import { fmt, pct } from '../../../shared/gradebook'
import { attemptScore, newQuiz, quizTotal, validateQuiz, useQuizBank } from '../../../shared/quizBank'
import QuizBuilder from './QuizBuilder'
import QuizResults from './QuizResults'
import '../../../shared/assessments.css'

function AssessmentsTab({ course, roster, onGo }) {
  const [bank, update, sync] = useQuizBank(course.coursecode)
  const [view, setView] = useState({ name: 'list' })
  const [pending, setPending] = useState(null)
  const [notice, setNotice] = useState('')

  const quiz = bank.quizzes.find((q) => q.id === view.id)

  const save = (next) => {
    update((b) => ({
      ...b,
      quizzes: b.quizzes.some((q) => q.id === next.id)
        ? b.quizzes.map((q) => (q.id === next.id ? next : q))
        : [...b.quizzes, next],
    }))
    setView({ name: 'list' })
  }

  const togglePublish = (q) => {
    if (q.status !== 'published') {
      const problems = validateQuiz(q)
      if (problems.length) {
        setNotice(`"${q.title || 'Untitled quiz'}" cannot be published yet. ${problems[0].message}`)
        return
      }
    }
    setNotice('')
    update((b) => ({
      ...b,
      quizzes: b.quizzes.map((x) => (x.id === q.id ? { ...x, status: q.status === 'published' ? 'draft' : 'published' } : x)),
    }))
  }

  const duplicate = (q) => {
    const copy = JSON.parse(JSON.stringify(q))
    update((b) => ({
      ...b,
      quizzes: [
        ...b.quizzes,
        { ...copy, id: `${q.id}-copy-${Date.now().toString(36)}`, title: `${q.title} (copy)`, status: 'draft', createdAt: Date.now() },
      ],
    }))
  }

  const remove = () => {
    update((b) => ({
      ...b,
      quizzes: b.quizzes.filter((q) => q.id !== pending.id),
      attempts: b.attempts.filter((a) => a.quizId !== pending.id),
    }))
    setPending(null)
  }

  if (view.name === 'build') {
    return (
      <QuizBuilder
        key={view.id || 'new'}
        initial={quiz || newQuiz()}
        onSave={save}
        onCancel={() => setView({ name: 'list' })}
      />
    )
  }

  if (view.name === 'results' && quiz) {
    return (
      <QuizResults
        quiz={quiz}
        roster={roster}
        bank={bank}
        update={update}
        onBack={() => setView({ name: 'list' })}
        onEdit={() => setView({ name: 'build', id: quiz.id })}
        course={course}
        onGo={onGo}
      />
    )
  }

  return (
    <div className="as">
      <div className="as-head">
        <div>
          <h2>Quizzes &amp; Exams</h2>
          <p>Build questions, publish to your class, and review every submission.</p>
        </div>
        <button type="button" className="as-btn" onClick={() => setView({ name: 'build', id: null })}>
          + New quiz
        </button>
      </div>

      {notice && <div className="as-alert">{notice}</div>}
      {sync.error && <div className="as-alert">{sync.error}</div>}

      {sync.loading ? (
        <p className="as-note">Loading quizzes…</p>
      ) : bank.quizzes.length === 0 ? (
        <div className="as-empty">
          <strong>No quizzes yet</strong>
          <span>Create your first quiz with multiple choice, enumeration, or identification questions.</span>
          <button type="button" className="as-btn" onClick={() => setView({ name: 'build', id: null })}>
            + Create a quiz
          </button>
        </div>
      ) : (
        <div className="as-grid">
          {[...bank.quizzes].reverse().map((q) => {
            const done = bank.attempts.filter((a) => a.quizId === q.id && a.status === 'submitted')
            const total = quizTotal(q)
            const avg = done.length ? done.reduce((s, a) => s + pct(attemptScore(q, a), total), 0) / done.length : null
            const published = q.status === 'published'
            return (
              <article key={q.id} className="as-quiz">
                <div className="as-quiz-top">
                  <span className="as-pill as-pill-blue">{q.kind}</span>
                  <span className={`as-pill ${published ? 'as-pill-green' : 'as-pill-gray'}`}>
                    {published ? 'Published' : 'Draft'}
                  </span>
                </div>
                <h3>{q.title || 'Untitled quiz'}</h3>
                <div className="as-quiz-meta">
                  <span>{q.questions.length} {q.questions.length === 1 ? 'question' : 'questions'}</span>
                  <span>{fmt(total)} pts</span>
                  <span>{q.dueDate ? `Due ${formatDate(q.dueDate)}` : 'No due date'}</span>
                  {q.timeLimit > 0 && <span>{q.timeLimit} min</span>}
                </div>
                <div>
                  <div className="as-bar">
                    <i style={{ width: `${roster.length ? (done.length / roster.length) * 100 : 0}%` }} />
                  </div>
                  <div className="as-bar-label">
                    <span>
                      {done.length}/{roster.length} submitted
                    </span>
                    <span>{avg === null ? 'No average yet' : `Avg ${fmt(avg)}%`}</span>
                  </div>
                </div>
                <div className="as-quiz-actions">
                  <button type="button" className="as-btn as-btn-sm" onClick={() => setView({ name: 'results', id: q.id })}>
                    Results
                  </button>
                  <button type="button" className="as-btn as-btn-ghost as-btn-sm" onClick={() => setView({ name: 'build', id: q.id })}>
                    Edit
                  </button>
                  <button type="button" className="as-btn as-btn-ghost as-btn-sm" onClick={() => togglePublish(q)}>
                    {published ? 'Unpublish' : 'Publish'}
                  </button>
                  <button type="button" className="as-btn as-btn-ghost as-btn-sm" onClick={() => duplicate(q)}>
                    Duplicate
                  </button>
                  <button type="button" className="as-btn as-btn-danger as-btn-sm" onClick={() => setPending(q)}>
                    Delete
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {pending && (
        <Confirm
          title="Delete this quiz?"
          text={`"${pending.title || 'Untitled quiz'}" and all student submissions will be removed.`}
          label="Delete"
          onConfirm={remove}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  )
}

export default AssessmentsTab