import { useCallback, useState } from 'react'
import { quizzes } from '../../../api'
import { useLoad } from '../../../shared/useLoad'
import { Alert, Confirm, Empty, Field, Modal, PlusIcon } from '../../../shared/ui'
import { byLastName, formatDate, lastFirst } from '../../../shared/format'
import ScoreInput from './ScoreInput'

const BLANK = { quizid: 0, title: '', duedate: '', totalpoints: '' }

function QuizTab({ course, roster }) {
  const code = course.coursecode
  const load = useCallback(() => Promise.all([quizzes.byCourse(code), quizzes.results(code)]), [code])
  const { data, setData, error, loading, reload } = useLoad(load)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [scoringId, setScoringId] = useState(null)
  const [scoreError, setScoreError] = useState('')
  const [pending, setPending] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  const [list, results] = data || [[], []]
  const scores = new Map(results.map((r) => [`${r.quizid}:${r.enrollmentid}`, r.score]))
  const scoredCount = (quizid) => results.filter((r) => r.quizid === quizid && typeof r.score === 'number').length
  const scoring = list.find((quiz) => quiz.quizid === scoringId)
  const students = [...roster].sort(byLastName)

  const set = (key) => (value) => setForm({ ...form, [key]: value })

  const closeForm = () => {
    setForm(null)
    setFormError('')
  }

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    setBusy(true)
    try {
      const body = {
        coursecode: code,
        title: form.title.trim(),
        duedate: form.duedate,
        totalpoints: Number(form.totalpoints),
      }
      if (form.quizid) await quizzes.update(form.quizid, body)
      else await quizzes.create(body)
      closeForm()
      reload()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const confirmRemove = async () => {
    setBusy(true)
    try {
      await quizzes.remove(pending.quizid)
      setPending(null)
      reload()
    } catch (err) {
      setPending(null)
      setActionError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const saveScore = async (quiz, enrollmentid, score) => {
    try {
      const saved = await quizzes.saveResult({ quizid: quiz.quizid, enrollmentid, score })
      setData(([quizList, resultList]) => [
        quizList,
        [
          ...resultList.filter((r) => !(r.quizid === saved.quizid && r.enrollmentid === saved.enrollmentid)),
          saved,
        ],
      ])
      setScoreError('')
    } catch (err) {
      setScoreError(err.message)
    }
  }

  return (
    <div className="ui-card">
      <div className="tp-sv-toolbar">
        <strong className="tp-sv-section">Quizzes</strong>
        <div className="tp-sv-toolbar-actions">
          <button type="button" className="ui-btn ui-btn-sm" onClick={() => setForm(BLANK)}>
            <PlusIcon />
            Create quiz
          </button>
        </div>
      </div>
      <p className="tp-sv-note">Students are notified about new quizzes and see their scores as soon as you save them.</p>
      {(error || actionError) && <Alert>{error || actionError}</Alert>}

      {loading ? (
        <div className="ui-loading">Loading quizzes...</div>
      ) : list.length === 0 ? (
        <Empty title="No quizzes yet" text="Quizzes you create for this subject will appear here." />
      ) : (
        <ul className="tp-quiz-list">
          {list.map((quiz) => (
            <li key={quiz.quizid}>
              <div>
                <strong>{quiz.title}</strong>
                <span>
                  Due {formatDate(quiz.duedate)} · {quiz.totalpoints} points · {scoredCount(quiz.quizid)}/{roster.length} scored
                </span>
              </div>
              <div className="tp-quiz-actions">
                <button type="button" className="ui-btn ui-btn-sm" onClick={() => setScoringId(quiz.quizid)}>
                  Scores
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn-sm ui-btn-ghost"
                  onClick={() =>
                    setForm({ quizid: quiz.quizid, title: quiz.title, duedate: quiz.duedate, totalpoints: quiz.totalpoints })
                  }
                >
                  Edit
                </button>
                <button type="button" className="ui-btn ui-btn-sm ui-btn-ghost" onClick={() => setPending(quiz)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {form && (
        <Modal
          title={form.quizid ? 'Edit quiz' : 'Create quiz'}
          text={form.quizid ? '' : 'Every student in this class is notified.'}
          onClose={closeForm}
        >
          <form onSubmit={submit}>
            {formError && <Alert>{formError}</Alert>}
            <Field label="Title" value={form.title} placeholder="e.g. Quiz 1: Agile basics" onChange={set('title')} />
            <Field label="Due date" type="date" value={form.duedate} onChange={set('duedate')} />
            <Field label="Total points" type="number" min={1} max={1000} value={form.totalpoints} placeholder="20" onChange={set('totalpoints')} />
            <div className="ui-actions">
              <button type="button" className="ui-btn ui-btn-ghost" onClick={closeForm}>
                Cancel
              </button>
              <button type="submit" className="ui-btn" disabled={busy}>
                {busy ? 'Saving...' : form.quizid ? 'Save' : 'Create'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {scoring && (
        <Modal
          wide
          title={scoring.title}
          text={`Scores out of ${scoring.totalpoints}. They save when you leave the box.`}
          onClose={() => {
            setScoringId(null)
            setScoreError('')
          }}
        >
          {scoreError && <Alert>{scoreError}</Alert>}
          {students.length === 0 ? (
            <Empty title="No students yet" text="Share the class code so students can join this subject." />
          ) : (
            <ul className="tp-score-list">
              {students.map((r) => (
                <li key={r.enrollmentid}>
                  <strong>{lastFirst(r.student.user.fullname)}</strong>
                  <ScoreInput
                    value={scores.get(`${scoring.quizid}:${r.enrollmentid}`)}
                    max={scoring.totalpoints}
                    onSave={(score) => saveScore(scoring, r.enrollmentid, score)}
                  />
                </li>
              ))}
            </ul>
          )}
          <div className="ui-actions">
            <button
              type="button"
              className="ui-btn ui-btn-ghost"
              onClick={() => {
                setScoringId(null)
                setScoreError('')
              }}
            >
              Done
            </button>
          </div>
        </Modal>
      )}

      {pending && (
        <Confirm
          title="Delete this quiz?"
          text={`${pending.title} and all of its scores will be deleted.`}
          label="Delete"
          busy={busy}
          onConfirm={confirmRemove}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  )
}

export default QuizTab