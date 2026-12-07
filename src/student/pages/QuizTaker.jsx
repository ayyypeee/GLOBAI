import { useEffect, useRef, useState } from 'react'
import { Confirm } from '../../shared/ui'
import { isAnswered } from '../../shared/quizBank'
import { fmt } from '../../shared/gradebook'
import '../../shared/assessments.css'

const LETTERS = 'ABCDEFGH'

function clock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const sec = String(s % 60).padStart(2, '0')
  return h ? `${h}:${m}:${sec}` : `${m}:${sec}`
}

function QuizTaker({ quiz, attempt, onAnswer, onSubmit, onExit }) {
  const [idx, setIdx] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const fired = useRef(false)

  const deadline = quiz.timeLimit > 0 ? attempt.startedAt + quiz.timeLimit * 60000 : null
  const remaining = deadline ? deadline - now : null

  useEffect(() => {
    if (!deadline) return undefined
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [deadline])

  useEffect(() => {
    if (remaining !== null && remaining <= 0 && !fired.current) {
      fired.current = true
      onSubmit()
    }
  }, [remaining, onSubmit])

  const q = quiz.questions[idx]
  const answers = attempt.answers || {}
  const answeredCount = quiz.questions.filter((x) => isAnswered(x, answers[x.id])).length
  const last = idx === quiz.questions.length - 1
  const unanswered = quiz.questions.length - answeredCount

  const setEnum = (i, value) => {
    const n = q.answers.length
    const cur = Array.isArray(answers[q.id]) ? answers[q.id] : []
    const next = Array.from({ length: n }, (_, k) => cur[k] ?? '')
    next[i] = value
    onAnswer(q.id, next)
  }

  return (
    <div className="as">
      <div className="as-take-bar">
        <div>
          <button type="button" className="as-back" onClick={onExit}>
            ← Save and exit
          </button>
          <div className="as-head">
            <h2>{quiz.title}</h2>
          </div>
        </div>
        {remaining !== null && (
          <span className={`as-timer${remaining < 60000 ? ' low' : ''}`} role="timer">
            ⏱ {clock(remaining)}
          </span>
        )}
      </div>

      <div className="as-progress" aria-label="Progress">
        <i style={{ width: `${(answeredCount / quiz.questions.length) * 100}%` }} />
      </div>

      <div className="as-take">
        <section className="as-card as-question">
          <div className="as-question-meta">
            <span>
              Question {idx + 1} of {quiz.questions.length}
            </span>
            <span>
              {fmt(q.points)} {Number(q.points) === 1 ? 'point' : 'points'}
            </span>
          </div>
          <p className="as-question-text">{q.text}</p>

          {q.type === 'mcq' &&
            q.choices
              .filter((c) => c.text.trim())
              .map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={answers[q.id] === c.id}
                  className={`as-opt${answers[q.id] === c.id ? ' on' : ''}`}
                  onClick={() => onAnswer(q.id, c.id)}
                >
                  <span className="as-opt-letter">{LETTERS[i]}</span>
                  {c.text}
                </button>
              ))}

          {q.type === 'ident' && (
            <input
              className="as-input"
              style={{ fontSize: 16, padding: '12px 14px' }}
              placeholder="Type your answer"
              value={answers[q.id] || ''}
              onChange={(e) => onAnswer(q.id, e.target.value)}
            />
          )}

          {q.type === 'enum' && (
            <>
              <p className="as-note" style={{ marginBottom: 12 }}>
                List {q.answers.length} item(s). Order does not matter.
              </p>
              {q.answers.map((_, i) => (
                <div key={i} className="as-enum-row">
                  <b>{i + 1}.</b>
                  <input
                    className="as-input"
                    placeholder={`Item ${i + 1}`}
                    value={(Array.isArray(answers[q.id]) && answers[q.id][i]) || ''}
                    onChange={(e) => setEnum(i, e.target.value)}
                  />
                </div>
              ))}
            </>
          )}

          <div className="as-nav">
            <button type="button" className="as-btn as-btn-ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
              ← Previous
            </button>
            {last ? (
              <button type="button" className="as-btn" onClick={() => setConfirming(true)}>
                Submit quiz
              </button>
            ) : (
              <button type="button" className="as-btn" onClick={() => setIdx(idx + 1)}>
                Next →
              </button>
            )}
          </div>
        </section>

        <aside className="as-card">
          <h3>Questions</h3>
          <div className="as-navigator">
            {quiz.questions.map((x, i) => (
              <button
                key={x.id}
                type="button"
                aria-label={`Go to question ${i + 1}`}
                className={i === idx ? 'now' : isAnswered(x, answers[x.id]) ? 'done' : ''}
                onClick={() => setIdx(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <div className="as-legend">
            <span>■ Answered</span>
            <span>□ Not yet</span>
          </div>
          <p className="as-note" style={{ margin: '14px 0 12px' }}>
            {answeredCount} of {quiz.questions.length} answered. Your answers save automatically.
          </p>
          <button type="button" className="as-btn" style={{ width: '100%' }} onClick={() => setConfirming(true)}>
            Submit quiz
          </button>
        </aside>
      </div>

      {confirming && (
        <Confirm
          title="Submit your answers?"
          text={
            unanswered
              ? `You still have ${unanswered} unanswered question(s). They will count as zero. You cannot change answers after submitting.`
              : 'You cannot change your answers after submitting.'
          }
          label="Submit"
          onConfirm={() => {
            setConfirming(false)
            onSubmit()
          }}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  )
}

export default QuizTaker