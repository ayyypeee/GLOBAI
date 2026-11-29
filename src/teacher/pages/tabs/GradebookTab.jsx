import { useCallback, useState } from 'react'
import { grades } from '../../../api'
import { useLoad } from '../../../shared/useLoad'
import { Alert, Empty } from '../../../shared/ui'
import { GRADE_COLUMNS, finalGrade, fmt } from '../../../shared/grades'
import { detail } from '../../../shared/format'
import ScoreInput from './ScoreInput'

function GradebookTab({ course, roster }) {
  const code = course.coursecode
  const load = useCallback(() => grades.byCourse(code), [code])
  const { data, setData, error, loading } = useLoad(load)
  const [query, setQuery] = useState('')
  const [saveError, setSaveError] = useState('')

  const scores = {}
  ;(data || []).forEach((g) => {
    if (typeof g.score !== 'number') return
    scores[g.enrollmentid] = { ...scores[g.enrollmentid], [g.category]: g.score }
  })

  const save = async (r, category, score) => {
    try {
      const saved = await grades.save({ enrollmentid: r.enrollmentid, category, score })
      setData((list) => [
        ...(list || []).filter((g) => !(g.enrollmentid === saved.enrollmentid && g.category === saved.category)),
        saved,
      ])
      setSaveError('')
    } catch (err) {
      setSaveError(err.message)
    }
  }

  const exportCsv = () => {
    const rows = [['Student', ...GRADE_COLUMNS, 'Final grade']]
    roster.forEach((r) => {
      const s = scores[r.enrollmentid] || {}
      const final = finalGrade(s)
      rows.push([
        r.student.user.fullname,
        ...GRADE_COLUMNS.map((c) => s[c] ?? ''),
        final === null ? '' : Math.round(final * 100) / 100,
      ])
    })
    const csv = rows.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${code}-grades.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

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
          <button type="button" className="ui-btn ui-btn-sm ui-btn-ghost" disabled={roster.length === 0} onClick={exportCsv}>
            Export
          </button>
        </div>
      </div>
      <p className="tp-sv-note">Grades are out of 100 and save when you leave the box. Students see them right away.</p>
      {(error || saveError) && <Alert>{error || saveError}</Alert>}

      {roster.length === 0 ? (
        <Empty title="No students yet" text="Share the class code so students can join this subject." />
      ) : loading ? (
        <div className="ui-loading">Loading grades...</div>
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
                rows.map((r) => {
                  const s = scores[r.enrollmentid] || {}
                  return (
                    <tr key={r.enrollmentid}>
                      <td>
                        <strong>{r.student.user.fullname}</strong>
                        <span>{detail(r)}</span>
                      </td>
                      {GRADE_COLUMNS.map((c) => (
                        <td key={c}>
                          <ScoreInput value={s[c]} max={100} onSave={(score) => save(r, c, score)} />
                        </td>
                      ))}
                      <td className="tp-gb-final">{fmt(finalGrade(s))}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default GradebookTab