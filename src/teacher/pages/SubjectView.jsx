import { useState } from 'react'
import { byLastName } from '../../shared/format'
import GradebookTab from './tabs/GradebookTab'
import AttendanceTab from './tabs/AttendanceTab'
import QuizTab from './tabs/QuizTab'
import ConcernsTab from './tabs/ConcernsTab'
import './tabs/tabs.css'

const TABS = [
  { key: 'gradebook', label: 'Gradebook' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'quizzes', label: 'Quiz Manager' },
  { key: 'concerns', label: 'Grade Concerns' },
  { key: 'reports', label: 'Reports' },
]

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

function SubjectView({ course, roster, onBack }) {
  const [tab, setTab] = useState('gradebook')
  const size = roster.length
  const students = [...roster].sort(byLastName)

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

      {tab === 'gradebook' && <GradebookTab course={course} roster={students} />}
      {tab === 'attendance' && <AttendanceTab course={course} roster={students} />}
      {tab === 'quizzes' && <QuizTab course={course} roster={students} />}
      {tab === 'concerns' && <ConcernsTab course={course} />}
      {tab === 'reports' && <ReportsTab course={course} roster={students} />}
    </div>
  )
}

export default SubjectView