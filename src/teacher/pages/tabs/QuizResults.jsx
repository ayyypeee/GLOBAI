import { useEffect, useState } from 'react'
import { gradebook } from '../../../api'
import { Alert, Confirm, Modal } from '../../../shared/ui'
import { lastFirst } from '../../../shared/format'
import { defaultTarget, fmt, normalizeBook, pct, recordQuiz } from '../../../shared/gradebook'
import {
  attemptScore,
  autoScore,
  correctAnswerText,
  findAttempt,
  questionMax,
  questionScore,
  quizTotal,
  studentAnswerText,
} from '../../../shared/quizBank'
import AnswerEditor from './AnswerEditor'
import '../../../shared/assessments.css'

const studentIdOf = (r) => String(r.student?.user?.userid ?? r.student?.userid ?? r.enrollmentid)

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

function QuizResults({ quiz, roster, bank, update, onBack, onEdit, course, onGo }) {
  const code = course.coursecode
  const [gb, setGb] = useState(null) // the saved gradebook, to show what is already recorded
  const [recording, setRecording] = useState('') // '' | 'all' | enrollment id
  const [recordOpen, setRecordOpen] = useState(false)
  const [pick, setPick] = useState('')
  const [recordError, setRecordError] = useState('')
  const [reviewId, setReviewId] = useState(null)
  const [editingQ, setEditingQ] = useState(null)
  const [retake, setRetake] = useState(null)

  useEffect(() => {
    let off = false
    gradebook
      .get(code)
      .then((d) => {
        if (!off) setGb(normalizeBook(d))
      })
      .catch(() => {})
    return () => {
      off = true
    }
  }, [code])

  const total = quizTotal(quiz)
  const submitted = bank.attempts.filter((a) => a.quizId === quiz.id && a.status === 'submitted')
  const percents = submitted.map((a) => pct(attemptScore(quiz, a), total))
  const avg = percents.length ? percents.reduce((s, p) => s + p, 0) / percents.length : null
  const review = bank.attempts.find((a) => a.id === reviewId)
  const reviewStudent = review && roster.find((r) => studentIdOf(r) === review.studentId)

  // every student of the class, plus anyone who has an attempt but is not on the class list
  const listedIds = new Set(roster.map(studentIdOf))
  const rows = [
    ...roster.map((r) => ({ key: r.enrollmentid, enrollmentid: r.enrollmentid, studentId: studentIdOf(r), name: r.student.user.fullname, listed: true })),
    ...bank.attempts
      .filter((a) => a.quizId === quiz.id && !listedIds.has(a.studentId))
      .map((a) => ({ key: a.id, studentId: a.studentId, name: a.studentName || 'Unknown student', listed: false })),
  ]

  const patchQuiz = (change) =>
    update((b) => ({ ...b, quizzes: b.quizzes.map((x) => (x.id === quiz.id ? { ...x, ...change } : x)) }))

  const patchAttempt = (id, change) =>
    update((b) => ({ ...b, attempts: b.attempts.map((a) => (a.id === id ? { ...a, ...change } : a)) }))

  const patchQuestion = (next) =>
    patchQuiz({ questions: quiz.questions.map((q) => (q.id === next.id ? next : q)) })

  const commitScore = (attempt, q, raw) => {
    const auto = autoScore(q, attempt.answers?.[q.id])
    const overrides = { ...attempt.overrides }
    const value = raw.trim() === '' ? null : Math.min(Math.max(Number(raw), 0), questionMax(q))
    if (value === null || Number.isNaN(value) || value === auto) delete overrides[q.id]
    else overrides[q.id] = value
    patchAttempt(attempt.id, { overrides })
  }

  // ---------- record scores into the gradebook ----------
  const recordedItem = gb?.activities.find((a) => a.quizId === quiz.id)
  const recordedScore = (r) => {
    const v = recordedItem ? gb.scores[String(r.enrollmentid)]?.[recordedItem.id] : undefined
    return typeof v === 'number' ? v : null
  }
  const canRecord = rows.filter((r) => r.enrollmentid && findAttempt(bank, quiz.id, r.studentId)?.status === 'submitted')

  const targets = (gb?.config.periods || []).flatMap((p) =>
    p.components.map((c) => ({ value: `${p.id}|${c.id}`, label: `${p.label} — ${c.label}` })),
  )

  const openRecord = () => {
    const t = recordedItem
      ? { componentId: recordedItem.component, periodId: gb.config.periods.find((p) => p.components.some((c) => c.id === recordedItem.component))?.id }
      : gb && defaultTarget(gb.config, quiz.kind)
    setPick(t ? `${t.periodId}|${t.componentId}` : '')
    setRecordError('')
    setRecordOpen(true)
  }

  // Saves the scores, then opens the Gradebook on the first student that was recorded.
  const record = async (list, chosen) => {
    setRecording(list.length === 1 ? String(list[0].enrollmentid) : 'all')
    setRecordError('')
    try {
      // always start from the saved gradebook so nothing the teacher edited is overwritten
      const fresh = normalizeBook(await gradebook.get(code))
      const existing = fresh.activities.find((a) => a.quizId === quiz.id)
      const where =
        chosen || (existing ? { componentId: existing.component } : defaultTarget(fresh.config, quiz.kind))
      if (!where) throw new Error('The gradebook has no components yet. Open Gradebook → Edit computation and add one.')

      const scores = {}
      list.forEach((r) => {
        const attempt = findAttempt(bank, quiz.id, r.studentId)
        if (r.enrollmentid && attempt?.status === 'submitted') scores[r.enrollmentid] = attemptScore(quiz, attempt)
      })
      if (!Object.keys(scores).length) throw new Error('There are no submitted scores to record yet.')

      const { book } = recordQuiz(fresh, { quiz, max: total, componentId: where.componentId, scores })
      await gradebook.save(code, book)
      setGb(book)
      setRecordOpen(false)

      const periodId = book.config.periods.find((p) => p.components.some((c) => c.id === where.componentId))?.id
      const first = list.find((r) => scores[r.enrollmentid] !== undefined)
      if (onGo) onGo('gradebook', { enrollmentid: first.enrollmentid, periodId })
    } catch (err) {
      setRecordError(err.message || 'Could not record the scores.')
    } finally {
      setRecording('')
    }
  }

  const recordPick = () => {
    const [, componentId] = pick.split('|')
    if (!componentId) {
      setRecordError('Choose where to record this quiz.')
      return
    }
    record(canRecord, { componentId })
  }

  const confirmRetake = () => {
    update((b) => ({ ...b, attempts: b.attempts.filter((a) => a.id !== retake.id) }))
    setRetake(null)
    setReviewId(null)
  }

  return (
    <div className="as">
      <div className="as-head">
        <div>
          <button type="button" className="as-back" onClick={onBack}>
            ← Back to quizzes
          </button>
          <h2>{quiz.title}</h2>
          <p>
            {quiz.kind} · {quiz.questions.length} {quiz.questions.length === 1 ? 'question' : 'questions'} · {fmt(total)} {total === 1 ? 'point' : 'points'}
          </p>
        </div>
        <div className="as-head-actions">
          <button type="button" className="as-btn" disabled={canRecord.length === 0 || !gb} onClick={openRecord}>
            Record to grades
          </button>
          <button type="button" className="as-btn as-btn-ghost" onClick={onEdit}>
            Edit questions
          </button>
        </div>
      </div>

      {recordError && !recordOpen && <Alert>{recordError}</Alert>}

      <div className="as-stats">
        <div className="as-stat-card">
          <span>Submitted</span>
          <strong>
            {submitted.length}/{rows.length}
          </strong>
        </div>
        <div className="as-stat-card">
          <span>Average</span>
          <strong>{avg === null ? '—' : `${fmt(avg)}%`}</strong>
        </div>
        <div className="as-stat-card">
          <span>Highest</span>
          <strong>{percents.length ? `${fmt(Math.max(...percents))}%` : '—'}</strong>
        </div>
        <div className="as-stat-card">
          <span>Lowest</span>
          <strong>{percents.length ? `${fmt(Math.min(...percents))}%` : '—'}</strong>
        </div>
      </div>

      <div className="as-card">
        <h3>What students can see</h3>
        <Switch
          checked={quiz.showScore}
          onChange={(v) => patchQuiz({ showScore: v })}
          title="Show score"
          text="Turn off to hold scores until you finish checking."
        />
        <Switch
          checked={quiz.showAnswers}
          onChange={(v) => patchQuiz({ showAnswers: v })}
          title="Show correct answers"
          text="Students can review every question with the right answer."
        />
      </div>

      <div className="as-card">
        <h3>Submissions</h3>
        {rows.length === 0 ? (
          <p className="as-note">No students enrolled yet.</p>
        ) : (
          <div className="as-table-wrap">
            <table className="as-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Status</th>
                  <th className="as-right">Score</th>
                  <th className="as-right">Percent</th>
                  <th>Submitted</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const attempt = findAttempt(bank, quiz.id, r.studentId)
                  const done = attempt?.status === 'submitted'
                  const score = done ? attemptScore(quiz, attempt) : null
                  return (
                    <tr key={r.key}>
                      <td>
                        <strong>{lastFirst(r.name)}</strong>
                        {!r.listed && (
                          <span className="as-pill as-pill-amber" style={{ marginLeft: 8 }}>
                            Not on class list
                          </span>
                        )}
                      </td>
                      <td>
                        {done ? (
                          <span className="as-pill as-pill-green">Submitted</span>
                        ) : attempt ? (
                          <span className="as-pill as-pill-amber">In progress</span>
                        ) : (
                          <span className="as-pill as-pill-gray">Not taken</span>
                        )}
                      </td>
                      <td className="as-right">{done ? `${fmt(score)} / ${fmt(total)}` : '—'}</td>
                      <td className="as-right">{done ? `${fmt(pct(score, total))}%` : '—'}</td>
                      <td>{done ? new Date(attempt.submittedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''}</td>
                      <td className="as-right">
                        {done && (
                          <div className="as-row-actions">
                            {recordedScore(r) !== null && (
                              <span className={`as-pill ${recordedScore(r) === score ? 'as-pill-green' : 'as-pill-amber'}`}>
                                {recordedScore(r) === score ? 'In gradebook' : 'Changed'}
                              </span>
                            )}
                            <button
                              type="button"
                              className="as-btn as-btn-sm"
                              disabled={!r.enrollmentid || recording !== ''}
                              onClick={() => record([r])}
                            >
                              {recording === String(r.enrollmentid) ? 'Recording...' : 'Record'}
                            </button>
                            <button type="button" className="as-btn as-btn-ghost as-btn-sm" onClick={() => setReviewId(attempt.id)}>
                              Review
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {review && (
        <Modal
          wide
          title={reviewStudent ? reviewStudent.student.user.fullname : review.studentName || 'Student'}
          text={`Score ${fmt(attemptScore(quiz, review))} / ${fmt(total)} (${fmt(pct(attemptScore(quiz, review), total))}%). Edit points, or fix a correct answer if you spot a mistake. Every change saves right away.`}
          onClose={() => {
            setReviewId(null)
            setEditingQ(null)
          }}
        >
          {quiz.questions.map((q, i) => {
            const max = questionMax(q)
            const auto = autoScore(q, review.answers?.[q.id])
            const score = questionScore(q, review)
            const manual = typeof review.overrides?.[q.id] === 'number'
            const tone = score >= max ? 'right' : score <= 0 ? 'wrong' : 'partial'
            return (
              <div key={q.id} className={`as-review-q ${tone}`}>
                <div className="as-review-top">
                  <p>
                    {i + 1}. {q.text}
                  </p>
                  <span className={`as-pill ${tone === 'right' ? 'as-pill-green' : tone === 'wrong' ? 'as-pill-red' : 'as-pill-amber'}`}>
                    {fmt(score)} / {fmt(max)}
                  </span>
                </div>
                <dl className="as-kv">
                  <dt>Student answer</dt>
                  <dd>{studentAnswerText(q, review.answers?.[q.id])}</dd>
                  <dt>Correct answer</dt>
                  <dd>{correctAnswerText(q)}</dd>
                </dl>
                <div className="as-review-tools">
                  <label className="as-score-edit">
                    Points
                    <input
                      key={`${q.id}-${score}-${manual}`}
                      className={manual ? 'manual' : ''}
                      type="number"
                      min="0"
                      max={max}
                      step="0.5"
                      defaultValue={score}
                      onBlur={(e) => commitScore(review, q, e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                    />
                    / {fmt(max)}
                  </label>
                  {manual ? (
                    <>
                      <span className="as-pill as-pill-amber">Edited (auto: {fmt(auto)})</span>
                      <button type="button" className="as-btn as-btn-ghost as-btn-sm" onClick={() => commitScore(review, q, '')}>
                        Reset to auto
                      </button>
                    </>
                  ) : (
                    <span className="as-note">Auto-checked</span>
                  )}
                  <button
                    type="button"
                    className="as-btn as-btn-ghost as-btn-sm"
                    style={{ marginLeft: 'auto' }}
                    onClick={() => setEditingQ(editingQ === q.id ? null : q.id)}
                  >
                    {editingQ === q.id ? 'Close editor' : 'Edit question / answer'}
                  </button>
                </div>

                {editingQ === q.id && (
                  <div className="as-edit-box">
                    <p className="as-note" style={{ marginBottom: 10 }}>
                      Changes here re-score every student who answered this question.
                    </p>
                    <textarea
                      className="as-textarea"
                      value={q.text}
                      onChange={(e) => patchQuestion({ ...q, text: e.target.value })}
                    />
                    <label className="as-points" style={{ marginTop: 10 }}>
                      Points
                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        value={q.points}
                        onChange={(e) => patchQuestion({ ...q, points: Number(e.target.value) || 0 })}
                      />
                    </label>
                    <AnswerEditor q={q} onChange={patchQuestion} />
                  </div>
                )}
              </div>
            )
          })}

          <div className="as-field" style={{ marginTop: 16 }}>
            <label className="as-label" htmlFor="as-feedback">
              Comment to student (optional)
            </label>
            <textarea
              id="as-feedback"
              className="as-textarea"
              placeholder="Shown with the score if scores are visible"
              value={review.feedback || ''}
              onChange={(e) => patchAttempt(review.id, { feedback: e.target.value })}
            />
          </div>

          {recordError && <Alert>{recordError}</Alert>}
          <div className="ui-actions">
            <button type="button" className="as-btn as-btn-danger" onClick={() => setRetake(review)}>
              Allow retake
            </button>
            {reviewStudent && (
              <button
                type="button"
                className="as-btn as-btn-ghost"
                disabled={recording !== ''}
                onClick={() => {
                  setReviewId(null)
                  setEditingQ(null)
                  record([rows.find((r) => r.studentId === review.studentId)])
                }}
              >
                Record to grades
              </button>
            )}
            <button
              type="button"
              className="as-btn"
              onClick={() => {
                setReviewId(null)
                setEditingQ(null)
              }}
            >
              Done
            </button>
          </div>
        </Modal>
      )}

      {recordOpen && (
        <Modal
          title="Record to grades"
          text={`Adds ${quiz.title || 'this quiz'} (${fmt(total)} pts) to the gradebook and fills in the score of ${canRecord.length} ${canRecord.length === 1 ? 'student' : 'students'}. ${recordedItem ? 'It was recorded before, so the scores will be updated, not duplicated.' : ''}`}
          onClose={() => setRecordOpen(false)}
        >
          <label className="as-label" htmlFor="as-record-target">
            Record it under
          </label>
          <select id="as-record-target" className="as-select" value={pick} onChange={(e) => setPick(e.target.value)}>
            {targets.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          {recordError && <Alert>{recordError}</Alert>}
          <div className="ui-actions">
            <button type="button" className="as-btn as-btn-ghost" onClick={() => setRecordOpen(false)}>
              Cancel
            </button>
            <button type="button" className="as-btn" disabled={recording !== '' || !pick} onClick={recordPick}>
              {recording === 'all' ? 'Recording...' : 'Record and open grades'}
            </button>
          </div>
        </Modal>
      )}

      {retake && (
        <Confirm
          title="Allow a retake?"
          text="This deletes the student's submission so they can take the quiz again."
          label="Delete and allow retake"
          onConfirm={confirmRetake}
          onCancel={() => setRetake(null)}
        />
      )}
    </div>
  )
}

export default QuizResults