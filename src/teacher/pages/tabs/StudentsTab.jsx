import { useState } from 'react'
import { enrollments } from '../../../api'
import { Alert, Confirm, Empty } from '../../../shared/ui'
import { detail, formatDate, lastFirst } from '../../../shared/format'
import StudentGrades from './StudentGrades'

function initialsOf(name) {
  const words = (name || '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[words.length - 1][0]).toUpperCase()
}

function StudentsTab({ course, roster, onChanged, onEditGrades }) {
  const [query, setQuery] = useState('')
  const [pending, setPending] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const q = query.trim().toLowerCase()
  const rows = roster.filter((r) => !q || r.student.user.fullname.toLowerCase().includes(q))

  const remove = async () => {
    setBusy(true)
    try {
      await enrollments.remove(pending.enrollmentid)
      setPending(null)
      setError('')
      onChanged()
    } catch (err) {
      setPending(null)
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="ui-card">
      <div className="tp-sv-toolbar">
        <input
          className="tp-sv-search"
          type="text"
          value={query}
          placeholder="Search students..."
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="tp-st-count">
          {roster.length} enrolled · code {course.coursecode}
        </span>
      </div>

      {error && <Alert>{error}</Alert>}

      {roster.length === 0 ? (
        <Empty title="No students yet" text={`Share the code ${course.coursecode} so students can join this subject.`} />
      ) : rows.length === 0 ? (
        <Empty title="No matching students" text="Try a different name." />
      ) : (
        <ul className="tp-st-list">
          {rows.map((r) => (
            <li key={r.enrollmentid}>
              <span className="tp-st-avatar">{initialsOf(r.student.user.fullname)}</span>
              <div className="tp-st-info">
                <strong>{lastFirst(r.student.user.fullname)}</strong>
                <span>
                  {detail(r)}
                  {r.dateenrolled ? ` · Joined ${formatDate(r.dateenrolled)}` : ''}
                </span>
              </div>
              <div className="tp-st-actions">
                <button type="button" className="ui-btn ui-btn-sm ui-btn-ghost" onClick={() => setViewing(r)}>
                  View
                </button>
                <button type="button" className="ui-btn ui-btn-sm" onClick={() => onEditGrades(r)}>
                  Edit grades
                </button>
                <button type="button" className="ui-btn ui-btn-sm ui-btn-ghost" onClick={() => setPending(r)}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {viewing && <StudentGrades course={course} enrollment={viewing} onClose={() => setViewing(null)} />}

      {pending && (
        <Confirm
          title="Remove this student?"
          text={`${pending.student.user.fullname} will be removed from ${course.title}.`}
          label="Remove"
          busy={busy}
          onConfirm={remove}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  )
}

export default StudentsTab