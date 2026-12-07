import { byLastName } from '../../shared/format'
import DashboardTab from './tabs/DashboardTab'
import StudentsTab from './tabs/StudentsTab'
import GradeComputationTab from './tabs/GradeComputationTab'
import AttendanceTab from './tabs/AttendanceTab'
import AssessmentsTab from './tabs/AssessmentsTab'
import ConcernsTab from './tabs/ConcernsTab'
import './tabs/tabs.css'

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

function SubjectView({ course, roster, tab, onTab, onRosterChange }) {
  const size = roster.length
  const students = [...roster].sort(byLastName)

  return (
    <div className="tp-page">
      <section className="tp-sv-head">
        <span className="ui-code">{course.coursecode}</span>
        <h1>{course.title}</h1>
        <p>
          {course.units} {course.units === 1 ? 'unit' : 'units'} · {size} {size === 1 ? 'student' : 'students'}
        </p>
      </section>

      {tab === 'dashboard' && <DashboardTab course={course} roster={students} onGo={onTab} />}
      {tab === 'students' && <StudentsTab course={course} roster={students} onChanged={onRosterChange} />}
      {tab === 'gradebook' && <GradeComputationTab course={course} roster={students} />}
      {tab === 'attendance' && <AttendanceTab course={course} roster={students} />}
      {tab === 'quizzes' && <AssessmentsTab course={course} roster={students} />}
      {tab === 'concerns' && <ConcernsTab course={course} />}
      {tab === 'reports' && <ReportsTab course={course} roster={students} />}
    </div>
  )
}

export default SubjectView