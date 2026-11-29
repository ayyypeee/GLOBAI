import { useCallback, useState } from 'react'
import { concerns } from '../../../api'
import { LIVE, useLoad } from '../../../shared/useLoad'
import { Alert, Empty, Modal, TextArea } from '../../../shared/ui'
import { formatDateTime } from '../../../shared/format'

const FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'OPEN', label: 'Open' },
  { key: 'RESOLVED', label: 'Resolved' },
]

function ConcernsTab({ course }) {
  const code = course.coursecode
  const load = useCallback(() => concerns.byCourse(code), [code])
  const { data, setData, error, loading } = useLoad(load, LIVE)
  const [filter, setFilter] = useState('ALL')
  const [replying, setReplying] = useState(null)
  const [text, setText] = useState('')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const list = data || []
  const visible = list.filter((c) => filter === 'ALL' || c.status === filter)

  const openReply = (concern) => {
    setReplying(concern)
    setText(concern.reply || '')
    setFormError('')
  }

  const closeReply = () => {
    setReplying(null)
    setFormError('')
  }

  const send = async (status) => {
    if (!text.trim()) {
      setFormError('Write a reply first.')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const saved = await concerns.reply(replying.concernid, { reply: text, status })
      setData((current) => current.map((c) => (c.concernid === saved.concernid ? saved : c)))
      closeReply()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="ui-card">
      <div className="tp-sv-toolbar">
        <div className="tp-sv-seg">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={filter === f.key ? 'tp-sv-seg-btn on-present' : 'tp-sv-seg-btn'}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      {error && <Alert>{error}</Alert>}

      {loading ? (
        <div className="ui-loading">Loading concerns...</div>
      ) : visible.length === 0 ? (
        <Empty
          title={list.length === 0 ? 'No grade concerns' : 'Nothing here'}
          text={list.length === 0 ? 'Concerns from students in this subject will show up here.' : 'Try another filter.'}
        />
      ) : (
        <div>
          {visible.map((c) => (
            <article key={c.concernid} className="tp-concern">
              <div className="tp-concern-top">
                <div>
                  <strong>{c.studentname}</strong>
                  <span>
                    {c.gradeitem} · {formatDateTime(c.datecreated)}
                  </span>
                </div>
                <span className={c.status === 'OPEN' ? 'tp-pill tp-pill-open' : 'tp-pill tp-pill-done'}>
                  {c.status === 'OPEN' ? 'Open' : 'Resolved'}
                </span>
              </div>
              <p>{c.message}</p>
              {c.reply && <div className="tp-concern-reply">{c.reply}</div>}
              <button type="button" className="ui-btn ui-btn-sm ui-btn-ghost tp-concern-btn" onClick={() => openReply(c)}>
                {c.reply ? 'Edit reply' : 'Reply'}
              </button>
            </article>
          ))}
        </div>
      )}

      {replying && (
        <Modal wide title={`Reply to ${replying.studentname}`} text={`${replying.gradeitem}: ${replying.message}`} onClose={closeReply}>
          {formError && <Alert>{formError}</Alert>}
          <TextArea label="Your reply" value={text} placeholder="Explain the grade or the change you made" onChange={setText} />
          <div className="ui-actions">
            <button type="button" className="ui-btn ui-btn-ghost" onClick={closeReply}>
              Cancel
            </button>
            <button type="button" className="ui-btn ui-btn-ghost" disabled={busy} onClick={() => send('OPEN')}>
              Send reply
            </button>
            <button type="button" className="ui-btn" disabled={busy} onClick={() => send('RESOLVED')}>
              Reply and resolve
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

export default ConcernsTab