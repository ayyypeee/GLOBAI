import { useState } from 'react'
import { byLastName } from '../../shared/format'
import DashboardTab from './tabs/DashboardTab'
import StudentsTab from './tabs/StudentsTab'
import GradeComputationTab from './tabs/GradeComputationTab'
import AttendanceTab from './tabs/AttendanceTab'
import AssessmentsTab from './tabs/AssessmentsTab'
import ConcernsTab from './tabs/ConcernsTab'
import './tabs/tabs.css'

const REPORTS = [
  { id: 'grades', title: 'Grade report', text: 'Partial and final grades of every student in this subject.' },
  { id: 'attendance', title: 'Attendance report', text: 'Attendance record per student and per session.' },
  { id: 'summary', title: 'Class summary', text: 'Class average, attendance rate, and students at risk.' },
]

function ReportsTab({ course, roster }) {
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
        {REPORTS.map((r) => (
          <div key={r.id} className="ui-card tp-sv-report">
            <h3>{r.title}</h3>
            <p>{r.text}</p>
            <div className="tp-sv-report-actions">
              <button type="button" className="ui-btn ui-btn-sm tp-sv-blocked" disabled>
                Export to Excel
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

function SubjectView({ course, roster, tab, onTab, onRosterChange }) {
  const size = roster.length
  const students = [...roster].sort(byLastName)
  // lets other tabs open the Gradebook on one student: go('gradebook', { enrollmentid, periodId })
  const [focus, setFocus] = useState(null)
  const go = (next, target = null) => {
    setFocus(target)
    onTab(next)
  }

  return (
    <div className="tp-page">
      <section className="tp-sv-head">
        <span className="ui-code">{course.coursecode}</span>
        <h1>{course.title}</h1>
        <p>
          {course.units} {course.units === 1 ? 'unit' : 'units'} · {size} {size === 1 ? 'student' : 'students'}
        </p>
      </section>

      {tab === 'dashboard' && <DashboardTab course={course} roster={students} onGo={go} />}
      {tab === 'students' && <StudentsTab course={course} roster={students} onChanged={onRosterChange} onEditGrades={(r) => go('gradebook', { enrollmentid: r.enrollmentid })} />}
      {tab === 'gradebook' && <GradeComputationTab course={course} roster={students} focus={focus} onFocusUsed={() => setFocus(null)} />}
      {tab === 'attendance' && <AttendanceTab course={course} roster={students} />}
      {tab === 'quizzes' && <AssessmentsTab course={course} roster={students} onGo={go} />}
      {tab === 'concerns' && <ConcernsTab course={course} />}
      {tab === 'reports' && <ReportsTab course={course} roster={students} />}
    </div>
  )
}

export default SubjectView