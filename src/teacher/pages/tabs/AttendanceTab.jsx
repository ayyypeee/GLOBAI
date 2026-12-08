import { Fragment, useCallback, useState } from 'react'
import { attendance } from '../../../api'
import { useLoad } from '../../../shared/useLoad'
import { Alert, Empty } from '../../../shared/ui'
import { attendanceStats } from '../../../shared/grades'
import { byLastName, detail, formatDate, lastFirst, todayLocal } from '../../../shared/format'

const STATUSES = [
  { key: 'PRESENT', label: 'Present', cls: 'present' },
  { key: 'LATE', label: 'Late', cls: 'late' },
  { key: 'ABSENT', label: 'Absent', cls: 'absent' },
]

function AttendanceTab({ course, roster }) {
  const code = course.coursecode
  const load = useCallback(() => attendance.byCourse(code), [code])
  const { data, setData, error, loading } = useLoad(load)
  const [date, setDate] = useState(todayLocal())
  const [draft, setDraft] = useState({})
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const [saveError, setSaveError] = useState('')
  const [busy, setBusy] = useState(false)
  const [group, setGroup] = useState('')
  const [expanded, setExpanded] = useState(null)

  const records = data || []
  const saved = {}
  records.filter((a) => a.sessiondate === date).forEach((a) => {
    saved[a.enrollmentid] = a.status
  })
  const statusOf = (id) => draft[id] || saved[id]

  const changeDate = (value) => {
    setDate(value)
    setDraft({})
    setNotice('')
  }

  const mark = (id, status) => {
    setDraft({ ...draft, [id]: status })
    setNotice('')
  }

  const markAll = () => {
    const all = {}
    roster.forEach((r) => {
      all[r.enrollmentid] = 'PRESENT'
    })
    setDraft(all)
    setNotice('')
  }

  const save = async () => {
    setBusy(true)
    setSaveError('')
    try {
      const marks = Object.entries(draft).map(([id, status]) => ({ enrollmentid: Number(id), status }))
      const result = await attendance.save({ coursecode: code, sessiondate: date, marks })
      const keys = new Set(result.map((a) => `${a.enrollmentid}:${a.sessiondate}`))
      setData([...records.filter((a) => !keys.has(`${a.enrollmentid}:${a.sessiondate}`)), ...result])
      setDraft({})
      setNotice('Attendance saved. Students can see it now.')
    } catch (err) {
      setSaveError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const count = (status) => roster.filter((r) => statusOf(r.enrollmentid) === status).length
  const unmarked = roster.filter((r) => !statusOf(r.enrollmentid)).length
  const dirty = Object.keys(draft).length > 0

  const overall = [...roster].sort(byLastName).map((r) => ({
    r,
    stats: attendanceStats(records.filter((a) => a.enrollmentid === r.enrollmentid)),
  }))
  const groups = [
    { key: 'perfect', label: 'Complete attendance', list: overall.filter((x) => x.stats.total > 0 && x.stats.late === 0 && x.stats.absent === 0) },
    { key: 'late', label: 'With lates', list: overall.filter((x) => x.stats.late > 0) },
    { key: 'absent', label: 'With absences', list: overall.filter((x) => x.stats.absent > 0) },
    { key: 'none', label: 'No record yet', list: overall.filter((x) => x.stats.total === 0) },
  ]
  const picked = groups.find((g) => g.key === group)
  const shown = picked ? picked.list : overall

  const q = query.trim().toLowerCase()
  const rows = [...roster].sort(byLastName).filter((r) => !q || r.student.user.fullname.toLowerCase().includes(q))

  return (
    <div className="ui-card">
      <div className="tp-sv-toolbar">
        <div style={{ display: 'flex', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
          <label className="tp-sv-date">
            <span>Session date</span>
            <input type="date" value={date} onChange={(e) => changeDate(e.target.value)} />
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
          <button type="button" className="ui-btn ui-btn-sm" disabled={!dirty || busy || !date} onClick={save}>
            {busy ? 'Saving...' : 'Save attendance'}
          </button>
        </div>
      </div>

      {notice && <p className="tp-sv-note">{notice}</p>}
      {(error || saveError) && <Alert>{error || saveError}</Alert>}

      {roster.length === 0 ? (
        <Empty title="No students yet" text="Share the class code so students can join this subject." />
      ) : loading ? (
        <div className="ui-loading">Loading attendance...</div>
      ) : (
        <>
          <div className="tp-att-sum">
            {groups.map((g) => (
              <button
                key={g.key}
                type="button"
                className={group === g.key ? 'tp-att-box on' : 'tp-att-box'}
                onClick={() => setGroup(group === g.key ? '' : g.key)}
              >
                <strong>{g.list.length}</strong>
                <span>{g.label}</span>
              </button>
            ))}
          </div>

          <div className="tp-att-table-wrap">
            <table className="tp-att-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Present</th>
                  <th>Late</th>
                  <th>Absent</th>
                  <th>Rate</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {shown.length === 0 && (
                  <tr>
                    <td colSpan="6" className="tp-att-none">No students in this group.</td>
                  </tr>
                )}
                {shown.map(({ r, stats }) => {
                  const open = expanded === r.enrollmentid
                  const sessions = records
                    .filter((a) => a.enrollmentid === r.enrollmentid)
                    .sort((x, y) => y.sessiondate.localeCompare(x.sessiondate))
                  const status =
                    stats.total === 0
                      ? { text: 'No record', cls: '' }
                      : stats.absent > 0
                        ? { text: 'Has absences', cls: 'tp-sv-chip-red' }
                        : stats.late > 0
                          ? { text: 'Has lates', cls: 'tp-sv-chip-amber' }
                          : { text: 'Complete', cls: 'tp-sv-chip-green' }
                  return (
                    <Fragment key={r.enrollmentid}>
                      <tr className="tp-att-row" onClick={() => setExpanded(open ? null : r.enrollmentid)}>
                        <td><strong>{lastFirst(r.student.user.fullname)}</strong></td>
                        <td>{stats.present}</td>
                        <td>{stats.late}</td>
                        <td>{stats.absent}</td>
                        <td>{stats.rate === null ? '—' : `${stats.rate}%`}</td>
                        <td><span className={`tp-sv-chip ${status.cls}`}>{status.text}</span></td>
                      </tr>
                      {open && (
                        <tr>
                          <td colSpan="6" className="tp-att-dates">
                            {sessions.length === 0
                              ? 'No sessions recorded yet.'
                              : sessions.map((a) => (
                                  <span key={a.sessiondate} className={`tp-sv-chip ${a.status === 'PRESENT' ? 'tp-sv-chip-green' : a.status === 'LATE' ? 'tp-sv-chip-amber' : 'tp-sv-chip-red'}`}>
                                    {formatDate(a.sessiondate)} · {a.status.charAt(0) + a.status.slice(1).toLowerCase()}
                                  </span>
                                ))}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="tp-sv-summary">
            <span className="tp-sv-chip tp-sv-chip-green">Present {count('PRESENT')}</span>
            <span className="tp-sv-chip tp-sv-chip-amber">Late {count('LATE')}</span>
            <span className="tp-sv-chip tp-sv-chip-red">Absent {count('ABSENT')}</span>
            <span className="tp-sv-chip">Unmarked {unmarked}</span>
          </div>

          {rows.length === 0 ? (
            <Empty title="No matching students" text="Try a different name." />
          ) : (
            <ul className="tp-sv-att">
              {rows.map((r) => {
                const stats = attendanceStats(records.filter((a) => a.enrollmentid === r.enrollmentid))
                return (
                  <li key={r.enrollmentid}>
                    <div>
                      <strong>{lastFirst(r.student.user.fullname)}</strong>
                      <span>
                        {detail(r)}
                        {stats.rate !== null ? ` · ${stats.rate}% attendance` : ''}
                      </span>
                    </div>
                    <div className="tp-sv-seg">
                      {STATUSES.map((s) => (
                        <button
                          key={s.key}
                          type="button"
                          className={statusOf(r.enrollmentid) === s.key ? `tp-sv-seg-btn on-${s.cls}` : 'tp-sv-seg-btn'}
                          onClick={() => mark(r.enrollmentid, s.key)}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

export default AttendanceTab