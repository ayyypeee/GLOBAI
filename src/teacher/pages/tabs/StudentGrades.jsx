import { useCallback } from 'react'
import { gradebook } from '../../../api'
import { useLoad } from '../../../shared/useLoad'
import { Modal } from '../../../shared/ui'
import { computeGrade } from '../../../shared/gradebook'
import DetailedBreakdown from '../../../shared/GradeBreakdown'

function StudentGrades({ course, enrollment, onClose }) {
  const code = course.coursecode
  const load = useCallback(() => gradebook.get(code), [code])
  const { data, error, loading } = useLoad(load)

  const ready = data && data.config
  const id = String(enrollment.enrollmentid)
  const scores = ready ? data.scores?.[id] || {} : {}
  const extra = ready ? Number(data.extra?.[id]) || 0 : 0
  const result = ready ? computeGrade({ config: data.config, activities: data.activities || [] }, scores, extra) : null

  return (
    <Modal title={enrollment.student.user.fullname} text={course.title} onClose={onClose} wide>
      <div className="tp-gv-body">
        {loading && <p>Loading grades...</p>}
        {error && <div className="ui-alert">{error}</div>}
        {!loading && !error && !ready && <p>No gradebook has been set up for this class yet.</p>}
        {ready && (
          <div className="gb">
            <DetailedBreakdown result={result} scores={scores} />
          </div>
        )}
      </div>
      <div className="ui-actions">
        <button type="button" className="ui-btn ui-btn-ghost" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  )
}

export default StudentGrades
