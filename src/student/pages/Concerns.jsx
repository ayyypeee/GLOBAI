import { useCallback, useState } from 'react'
import { concerns } from '../../api'
import { Alert, Select, TextArea } from '../../shared/ui'
import { LIVE, useLoad } from '../../shared/useLoad'
import { GRADE_COLUMNS } from '../../shared/grades'
import { formatDateTime } from '../../shared/format'
import './Pages.css'

const ITEMS = [...GRADE_COLUMNS, 'Attendance']

function Concerns({ user, course }) {
  const code = course.coursecode
  const load = useCallback(() => concerns.byStudent(user.userid, code), [user.userid, code])
  const { data, setData, error, loading } = useLoad(load, LIVE)
  const [item, setItem] = useState('')
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    setBusy(true)
    try {
      const created = await concerns.create(user.userid, code, { gradeitem: item, message })
      setData((list) => [created, ...(list || [])])
      setItem('')
      setMessage('')
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const list = data || []

  return (
    <div className="sp-page">
      <div className="sp-head">
        <h1>Grade Concerns</h1>
        <p>Ask your {course.title} teacher about a grade or attendance record.</p>
      </div>

      {error && <div className="sp-alert">{error}</div>}

      <article className="sp-card sp-form-gap">
        <div className="sp-card-head">
          <h2 className="sp-card-title">New concern</h2>
        </div>
        <form onSubmit={submit}>
          {formError && <Alert>{formError}</Alert>}
          <Select label="Grade item" value={item} options={ITEMS} onChange={setItem} />
          <TextArea label="Your concern" value={message} placeholder="Explain what looks wrong" onChange={setMessage} />
          <div className="sp-form-actions">
            <button type="submit" className="ui-btn" disabled={busy}>
              {busy ? 'Sending...' : 'Send concern'}
            </button>
          </div>
        </form>
      </article>

      <article className="sp-card">
        <div className="sp-card-head">
          <h2 className="sp-card-title">My concerns</h2>
        </div>
        {loading ? (
          <div className="sp-loading">Loading concerns...</div>
        ) : list.length === 0 ? (
          <div className="sp-empty">
            <strong>No concerns yet</strong>
            <span>Concerns you send, and your teacher’s replies, will appear here.</span>
          </div>
        ) : (
          <div className="sp-list">
            {list.map((c) => (
              <div key={c.concernid} className="sp-row" style={{ display: 'block' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <div>
                    <span className="sp-row-title">{c.gradeitem}</span>
                    <span className="sp-row-sub">{formatDateTime(c.datecreated)}</span>
                  </div>
                  <span className={c.status === 'OPEN' ? 'sp-badge sp-badge-amber' : 'sp-badge sp-badge-green'}>
                    {c.status === 'OPEN' ? 'Open' : 'Resolved'}
                  </span>
                </div>
                <p className="sp-text">{c.message}</p>
                {c.reply && <div className="sp-reply">{c.reply}</div>}
              </div>
            ))}
          </div>
        )}
      </article>
    </div>
  )
}

export default Concerns