import { useState } from 'react'
import { Empty } from '../../shared/ui'

const TABS = [
  { key: 'gradebook', label: 'Gradebook' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'quizzes', label: 'Quiz Manager' },
  { key: 'concerns', label: 'Grade Concerns' },
  { key: 'reports', label: 'Reports' },
]

const GRADE_COLUMNS = ['Quizzes', 'Activities', 'Midterm', 'Finals']

const STATUSES = [
  { key: 'present', label: 'Present' },
  { key: 'late', label: 'Late' },
  { key: 'absent', label: 'Absent' },
]

const SUFFIX = /^(jr|sr|ii|iii|iv)\.?$/i

function todayLocal() {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

function detail(r) {
  return (
    [r.student?.program, r.student?.yearlevel ? `Year ${r.student.yearlevel}` : ''].filter(Boolean).join(' · ') ||
    r.student?.user?.username ||
    ''
  )
}

// splits a full name into last and first name ("Dela Cruz, Juan" or "Juan Dela Cruz")
function nameParts(fullname) {
  const name = (fullname || '').trim()
  if (name.includes(',')) {
    const [last, ...rest] = name.split(',')
    return { last: last.trim(), first: rest.join(',').trim() }
  }
  const words = name.split(/\s+/).filter(Boolean)
  if (words.length < 2) return { last: name, first: '' }
  let suffix = ''
  if (words.length > 2 && SUFFIX.test(words[words.length - 1])) suffix = ` ${words.pop()}`
  const last = words.pop()
  return { last, first: `${words.join(' ')}${suffix}` }
}

function byLastName(a, b) {
  const x = nameParts(a.student.user.fullname)
  const y = nameParts(b.student.user.fullname)
  const opts = { sensitivity: 'base' }
  return x.last.localeCompare(y.last, undefined, opts) || x.first.localeCompare(y.first, undefined, opts)
}

function lastFirst(fullname) {
  const { last, first } = nameParts(fullname)
  return first ? `${last}, ${first}` : last
}

function NoStudents() {
  return <Empty title="No students yet" text="Share the class code so students can join this subject." />
}

/* ---------- GRADEBOOK ---------- */
function GradebookTab({ roster }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const rows = roster.filter((r) => !q || r.student.user.fullname.toLowerCase().includes(q))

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
        <div className="tp-sv-toolbar-actions">
          <button type="button" className="ui-btn ui-btn-sm ui-btn-ghost" disabled>
            Import from Excel
          </button>
          <button type="button" className="ui-btn ui-btn-sm ui-btn-ghost" disabled>
            Export
          </button>
        </div>
      </div>
      <p className="tp-sv-note">Grade entry is not connected yet. Your enrolled students are listed so you can preview the gradebook.</p>

      {roster.length === 0 ? (
        <NoStudents />
      ) : (
        <div className="tp-sv-table-wrap">
          <table className="tp-sv-table">
            <thead>
              <tr>
                <th>Student</th>
                {GRADE_COLUMNS.map((c) => (
                  <th key={c}>{c}</th>
                ))}
                <th>Final grade</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={GRADE_COLUMNS.length + 2} className="tp-sv-none">
                    No matching students.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.enrollmentid}>
                    <td>
                      <strong>{r.student.user.fullname}</strong>
                      <span>{detail(r)}</span>
                    </td>
                    {GRADE_COLUMNS.map((c) => (
                      <td key={c} className="tp-sv-dash">
                        —
                      </td>
                    ))}
                    <td className="tp-sv-dash">—</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

/* ---------- ATTENDANCE ---------- */
function AttendanceTab({ roster }) {
  const [date, setDate] = useState(todayLocal())
  const [marks, setMarks] = useState({})
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')

  const mark = (id, status) => {
    setMarks({ ...marks, [id]: status })
    setNotice('')
  }
  const markAll = () => {
    const all = {}
    roster.forEach((r) => {
      all[r.enrollmentid] = 'present'
    })
    setMarks(all)
    setNotice('')
  }
  const count = (status) => roster.filter((r) => marks[r.enrollmentid] === status).length
  const unmarked = roster.filter((r) => !marks[r.enrollmentid]).length

  // alphabetical by last name, then filtered by the search box
  const q = query.trim().toLowerCase()
  const rows = [...roster]
    .sort(byLastName)
    .filter((r) => !q || r.student.user.fullname.toLowerCase().includes(q))

  return (
    <div className="ui-card">
      <div className="tp-sv-toolbar">
        <div style={{ display: 'flex', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
          <label className="tp-sv-date">
            <span>Session date</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <input
            className="tp-sv-search"
            type="text"
            value={query}
            placeholder="Search students..."
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="tp-sv-toolbar-actions">
          <button type="button" className="ui-btn ui-btn-sm ui-btn-ghost" disabled={roster.length === 0} onClick={markAll}>
            Mark all present
          </button>
          <button
            type="button"
            className="ui-btn ui-btn-sm"
            disabled={roster.length === 0}
            onClick={() => setNotice('Saving attendance is not connected yet, so nothing was stored.')}
          >
            Save attendance
          </button>
        </div>
      </div>

      {notice && <p className="tp-sv-note">{notice}</p>}

      {roster.length === 0 ? (
        <NoStudents />
      ) : (
        <>
          <div className="tp-sv-summary">
            <span className="tp-sv-chip tp-sv-chip-green">Present {count('present')}</span>
            <span className="tp-sv-chip tp-sv-chip-amber">Late {count('late')}</span>
            <span className="tp-sv-chip tp-sv-chip-red">Absent {count('absent')}</span>
            <span className="tp-sv-chip">Unmarked {unmarked}</span>
          </div>

          {rows.length === 0 ? (
            <Empty title="No matching students" text="Try a different name." />
          ) : (
            <ul className="tp-sv-att">
              {rows.map((r) => (
                <li key={r.enrollmentid}>
                  <div>
                    <strong>{lastFirst(r.student.user.fullname)}</strong>
                    <span>{detail(r)}</span>
                  </div>
                  <div className="tp-sv-seg">
                    {STATUSES.map((s) => (
                      <button
                        key={s.key}
                        type="button"
                        className={marks[r.enrollmentid] === s.key ? `tp-sv-seg-btn on-${s.key}` : 'tp-sv-seg-btn'}
                        onClick={() => mark(r.enrollmentid, s.key)}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

/* ---------- QUIZ MANAGER ---------- */
function QuizTab() {
  return (
    <div className="ui-card">
      <div className="tp-sv-toolbar">
        <strong className="tp-sv-section">Quizzes</strong>
        <div className="tp-sv-toolbar-actions">
          <button type="button" className="ui-btn ui-btn-sm" disabled>
            Create quiz
          </button>
        </div>
      </div>
      <p className="tp-sv-note">Quiz creation is not connected yet.</p>
      <Empty title="No quizzes yet" text="Quizzes you create for this subject will appear here." />
    </div>
  )
}

/* ---------- GRADE CONCERNS ---------- */
function ConcernsTab() {
  return (
    <div className="ui-card">
      <div className="tp-sv-table-wrap">
        <table className="tp-sv-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Grade item</th>
              <th>Message</th>
              <th>Status</th>
            </tr>
          </thead>
        </table>
      </div>
      <Empty title="No grade concerns" text="Concerns from students in this subject will show up here." />
    </div>
  )
}

/* ---------- REPORTS ---------- */
function ReportsTab({ course, roster }) {
  const reports = [
    { title: 'Grade report', text: 'Partial and final grades of every student in this subject.' },
    { title: 'Attendance report', text: 'Attendance record per student and per session.' },
    { title: 'Class summary', text: 'Class average, attendance rate, and students at risk.' },
  ]

  return (
    <>
      <div className="tp-sv-stats">
        <div className="ui-card tp-sv-stat">
          <span>Enrolled students</span>
          <strong>{roster.length}</strong>
        </div>
        <div className="ui-card tp-sv-stat">
          <span>Units</span>
          <strong>{course.units}</strong>
        </div>
      </div>

      <div className="tp-sv-reports">
        {reports.map((r) => (
          <div key={r.title} className="ui-card tp-sv-report">
            <h3>{r.title}</h3>
            <p>{r.text}</p>
            <div className="tp-sv-report-actions">
              <button type="button" className="ui-btn ui-btn-sm ui-btn-ghost" disabled>
                PDF
              </button>
              <button type="button" className="ui-btn ui-btn-sm ui-btn-ghost" disabled>
                Excel
              </button>
            </div>
          </div>
        ))}
      </div>
      <p className="tp-sv-note tp-sv-note-gap">Report export is not connected yet.</p>
    </>
  )
}

/* ---------- SUBJECT WORKSPACE ---------- */
function SubjectView({ course, roster, onBack }) {
  const [tab, setTab] = useState('gradebook')
  const size = roster.length

  return (
    <div className="tp-page">
      <button type="button" className="tp-sv-back" onClick={onBack}>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m15 18-6-6 6-6" />
        </svg>
        Classes
      </button>

      <section className="tp-sv-head">
        <span className="ui-code">{course.coursecode}</span>
        <h1>{course.title}</h1>
        <p>
          {course.units} {course.units === 1 ? 'unit' : 'units'} · {size} {size === 1 ? 'student' : 'students'}
        </p>
      </section>

      <div className="tp-sv-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={tab === t.key ? 'tp-sv-tab active' : 'tp-sv-tab'}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'gradebook' && <GradebookTab roster={roster} />}
      {tab === 'attendance' && <AttendanceTab roster={roster} />}
      {tab === 'quizzes' && <QuizTab />}
      {tab === 'concerns' && <ConcernsTab />}
      {tab === 'reports' && <ReportsTab course={course} roster={roster} />}
    </div>
  )
}

export default SubjectView