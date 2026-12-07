import { useState } from 'react'
import { QUESTION_TYPES, changeQuestionType, newQuestion, quizTotal, validateQuiz } from '../../../shared/quizBank'
import { fmt, uid } from '../../../shared/gradebook'
import AnswerEditor from './AnswerEditor'
import '../../../shared/assessments.css'

function Switch({ checked, onChange, title, text }) {
  return (
    <label className="as-switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="as-switch-track" />
      <div>
        <strong>{title}</strong>
        <span className="as-note">{text}</span>
      </div>
    </label>
  )
}

function QuizBuilder({ initial, onSave, onCancel }) {
  const [quiz, setQuiz] = useState(initial)
  const [showProblems, setShowProblems] = useState(false)
  const isPublished = quiz.status === 'published'

  const problems = validateQuiz(quiz)
  const badIds = new Set(problems.map((p) => p.qid).filter(Boolean))
  const set = (change) => setQuiz({ ...quiz, ...change })
  const setQuestion = (id, next) => set({ questions: quiz.questions.map((q) => (q.id === id ? next : q)) })

  const move = (i, dir) => {
    const list = [...quiz.questions]
    const j = i + dir
    if (j < 0 || j >= list.length) return
    ;[list[i], list[j]] = [list[j], list[i]]
    set({ questions: list })
  }

  const duplicate = (q) => {
    const copy = {
      ...q,
      id: uid(),
      choices: q.choices ? q.choices.map((c) => ({ ...c, id: uid() })) : undefined,
    }
    if (q.choices) copy.correct = copy.choices[q.choices.findIndex((c) => c.id === q.correct)]?.id || ''
    const list = [...quiz.questions]
    list.splice(list.indexOf(q) + 1, 0, copy)
    set({ questions: list })
  }

  const save = (publish) => {
    if (publish && problems.length) {
      setShowProblems(true)
      return
    }
    if (!quiz.title.trim()) {
      setShowProblems(true)
      return
    }
    onSave({ ...quiz, status: publish ? 'published' : isPublished ? 'published' : 'draft' })
  }

  return (
    <div className="as">
      <div>
        <button type="button" className="as-back" onClick={onCancel}>
          ← Back to quizzes
        </button>
      </div>

      <div className="as-builder">
        <div className="as-questions">
          <input
            className="as-title-input"
            placeholder="Untitled quiz"
            value={quiz.title}
            onChange={(e) => set({ title: e.target.value })}
          />

          {quiz.questions.map((q, i) => (
            <section key={q.id} className={`as-q${showProblems && badIds.has(q.id) ? ' bad' : ''}`}>
              <div className="as-q-head">
                <span className="as-q-num">{i + 1}</span>
                <div className="as-seg">
                  {Object.entries(QUESTION_TYPES).map(([type, label]) => (
                    <button
                      key={type}
                      type="button"
                      className={q.type === type ? 'on' : ''}
                      onClick={() => setQuestion(q.id, changeQuestionType(q, type))}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="as-q-tools">
                  <label className="as-points">
                    Points
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      value={q.points}
                      onChange={(e) => setQuestion(q.id, { ...q, points: e.target.value === '' ? '' : Number(e.target.value) })}
                    />
                  </label>
                  <button type="button" className="as-icon-btn" title="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                    ↑
                  </button>
                  <button
                    type="button"
                    className="as-icon-btn"
                    title="Move down"
                    disabled={i === quiz.questions.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    ↓
                  </button>
                  <button type="button" className="as-icon-btn" title="Duplicate" onClick={() => duplicate(q)}>
                    ⧉
                  </button>
                  <button
                    type="button"
                    className="as-icon-btn danger"
                    title="Delete question"
                    onClick={() => set({ questions: quiz.questions.filter((x) => x.id !== q.id) })}
                  >
                    ✕
                  </button>
                </div>
              </div>

              <textarea
                className="as-textarea"
                placeholder="Type your question here"
                value={q.text}
                onChange={(e) => setQuestion(q.id, { ...q, text: e.target.value })}
              />
              <AnswerEditor q={q} onChange={(next) => setQuestion(q.id, next)} />
              {showProblems &&
                problems
                  .filter((p) => p.qid === q.id)
                  .map((p) => (
                    <p key={p.message} className="as-q-error">
                      {p.message}
                    </p>
                  ))}
            </section>
          ))}

          <div className="as-add-bar">
            <strong>Add question:</strong>
            {Object.entries(QUESTION_TYPES).map(([type, label]) => (
              <button
                key={type}
                type="button"
                className="as-btn as-btn-ghost as-btn-sm"
                onClick={() => set({ questions: [...quiz.questions, newQuestion(type)] })}
              >
                + {label}
              </button>
            ))}
          </div>
        </div>

        <aside className="as-builder-side">
          <div className="as-card">
            <h3>Details</h3>
            <div className="as-field">
              <span className="as-label">Type</span>
              <div className="as-seg">
                {['Quiz', 'Exam'].map((k) => (
                  <button key={k} type="button" className={quiz.kind === k ? 'on' : ''} onClick={() => set({ kind: k })}>
                    {k}
                  </button>
                ))}
              </div>
            </div>
            <div className="as-field">
              <label className="as-label" htmlFor="as-desc">
                Instructions
              </label>
              <textarea
                id="as-desc"
                className="as-textarea"
                placeholder="Shown to students before they start"
                value={quiz.description}
                onChange={(e) => set({ description: e.target.value })}
              />
            </div>
            <div className="as-field as-row2">
              <div>
                <label className="as-label" htmlFor="as-due">
                  Due date
                </label>
                <input id="as-due" type="date" className="as-input" value={quiz.dueDate} onChange={(e) => set({ dueDate: e.target.value })} />
              </div>
              <div>
                <label className="as-label" htmlFor="as-time">
                  Minutes
                </label>
                <input
                  id="as-time"
                  type="number"
                  min="0"
                  className="as-input"
                  placeholder="0 = no limit"
                  value={quiz.timeLimit || ''}
                  onChange={(e) => set({ timeLimit: Number(e.target.value) || 0 })}
                />
              </div>
            </div>
          </div>

          <div className="as-card">
            <h3>What students can see</h3>
            <Switch
              checked={quiz.showScore}
              onChange={(v) => set({ showScore: v })}
              title="Show score"
              text="Students see their score right after submitting."
            />
            <Switch
              checked={quiz.showAnswers}
              onChange={(v) => set({ showAnswers: v })}
              title="Show correct answers"
              text="Students can review every question with the right answer."
            />
            <p className="as-note">You can change these anytime, even after students have submitted.</p>
          </div>

          <div className="as-card">
            <h3>Summary</h3>
            <div className="as-stat">
              <span>Questions</span>
              <b>{quiz.questions.length}</b>
            </div>
            <div className="as-stat">
              <span>Total points</span>
              <b>{fmt(quizTotal(quiz))}</b>
            </div>
            {showProblems && problems.length > 0 && (
              <ul className="as-problems">
                {problems.map((p) => (
                  <li key={p.message}>{p.message}</li>
                ))}
              </ul>
            )}
            <div className="as-quiz-actions" style={{ marginTop: 14 }}>
              {isPublished ? (
                <button type="button" className="as-btn" onClick={() => save(true)}>
                  Save changes
                </button>
              ) : (
                <>
                  <button type="button" className="as-btn" onClick={() => save(true)}>
                    Publish
                  </button>
                  <button type="button" className="as-btn as-btn-ghost" onClick={() => save(false)}>
                    Save draft
                  </button>
                </>
              )}
              <button type="button" className="as-btn as-btn-ghost" onClick={onCancel}>
                Cancel
              </button>
            </div>
            {isPublished && (
              <p className="as-note" style={{ marginTop: 10 }}>
                Changing correct answers or points re-scores every submission automatically.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

export default QuizBuilder