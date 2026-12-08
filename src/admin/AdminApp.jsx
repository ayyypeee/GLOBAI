import { useCallback, useMemo, useState } from 'react'
import { admin } from '../api'
import { BrandMark } from '../auth/AuthLayout'
import { Alert, Confirm, Empty } from '../shared/ui'
import { LIVE, useLoad } from '../shared/useLoad'
import '../shared/ui.css'
import './admin.css'

const TABS = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
]

const ROLE_LABEL = { STUDENT: 'Student', TEACHER: 'Teacher' }

function details(item) {
  if (item.role === 'STUDENT') {
    const parts = [item.program, item.yearlevel ? `Year ${item.yearlevel}` : null].filter(Boolean)
    return parts.length ? parts.join(' · ') : '—'
  }
  return item.department || '—'
}

function AdminApp({ user, onLogout }) {
  const [tab, setTab] = useState('PENDING')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const [confirmReject, setConfirmReject] = useState(null)

  const load = useCallback(() => admin.registrations(), [])
  const { data, setData, error: loadError, loading, reload } = useLoad(load, LIVE)
  const list = useMemo(() => data || [], [data])

  const counts = useMemo(() => {
    const result = { PENDING: 0, APPROVED: 0, REJECTED: 0 }
    list.forEach((item) => {
      result[item.status] = (result[item.status] || 0) + 1
    })
    return result
  }, [list])

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    return list.filter((item) => {
      if (item.status !== tab) return false
      if (roleFilter !== 'ALL' && item.role !== roleFilter) return false
      if (!term) return true
      return [item.fullname, item.username, item.email].some((value) => (value || '').toLowerCase().includes(term))
    })
  }, [list, tab, roleFilter, search])

  const change = async (item, action) => {
    setError('')
    setBusyId(item.userid)
    try {
      const updated = await action(item.userid)
      setData((current) => (current || []).map((row) => (row.userid === updated.userid ? updated : row)))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
      setConfirmReject(null)
    }
  }

  return (
    <div className="ui-portal">
      <header className="ui-top">
        <div className="ui-top-brand">
          <BrandMark size={36} />
          <span>Academiko Admin</span>
        </div>
        <div className="ad-top-right">
          <span className="ad-user">{user?.fullname || 'Administrator'}</span>
          <button type="button" className="ui-btn ui-btn-ghost ui-btn-sm" onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="ad-wrap">
        <div className="ui-head">
          <div>
            <h1>Account registrations</h1>
            <p>Approve or reject teachers and students who registered. Only approved accounts can log in.</p>
          </div>
          <button type="button" className="ui-btn ui-btn-ghost ui-btn-sm" onClick={reload}>
            Refresh
          </button>
        </div>

        <div className="ad-stats">
          {TABS.map((item) => (
            <div key={item.key} className={`ad-stat ad-stat-${item.key.toLowerCase()}`}>
              <strong>{counts[item.key] || 0}</strong>
              <span>{item.label}</span>
            </div>
          ))}
        </div>

        <section className="ui-card">
          <div className="ad-toolbar">
            <div className="ad-tabs" role="tablist">
              {TABS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.key}
                  className={tab === item.key ? 'ad-tab active' : 'ad-tab'}
                  onClick={() => setTab(item.key)}
                >
                  {item.label}
                  <span className="ad-count">{counts[item.key] || 0}</span>
                </button>
              ))}
            </div>
            <div className="ad-filters">
              <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} aria-label="Filter by role">
                <option value="ALL">All roles</option>
                <option value="TEACHER">Teachers</option>
                <option value="STUDENT">Students</option>
              </select>
              <input
                type="text"
                value={search}
                placeholder="Search name, username or email"
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {(error || loadError) && <Alert>{error || loadError}</Alert>}

          {loading ? (
            <div className="ui-loading">Loading registrations...</div>
          ) : visible.length === 0 ? (
            <Empty
              title={`No ${TABS.find((t) => t.key === tab).label.toLowerCase()} accounts`}
              text={tab === 'PENDING' ? 'New registrations will show up here for approval.' : 'Nothing to show here yet.'}
            />
          ) : (
            <div className="ad-table-wrap">
              <table className="ad-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Details</th>
                    <th>Email</th>
                    <th className="ad-actions-col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((item) => (
                    <tr key={item.userid}>
                      <td>
                        <strong>{item.fullname}</strong>
                        <span className="ad-sub">@{item.username}</span>
                      </td>
                      <td>
                        <span className={`ad-badge ad-badge-${item.role.toLowerCase()}`}>{ROLE_LABEL[item.role] || item.role}</span>
                      </td>
                      <td>{details(item)}</td>
                      <td>{item.email}</td>
                      <td className="ad-actions-col">
                        <div className="ad-actions">
                          {item.status !== 'APPROVED' && (
                            <button
                              type="button"
                              className="ui-btn ui-btn-sm"
                              disabled={busyId === item.userid}
                              onClick={() => change(item, admin.approve)}
                            >
                              Approve
                            </button>
                          )}
                          {item.status !== 'REJECTED' && (
                            <button
                              type="button"
                              className="ui-btn ui-btn-danger ui-btn-sm"
                              disabled={busyId === item.userid}
                              onClick={() => setConfirmReject(item)}
                            >
                              {item.status === 'APPROVED' ? 'Revoke' : 'Reject'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {confirmReject && (
        <Confirm
          title={confirmReject.status === 'APPROVED' ? 'Revoke access?' : 'Reject registration?'}
          text={`${confirmReject.fullname} will not be able to log in${
            confirmReject.status === 'APPROVED' ? ' anymore' : ''
          }. You can approve this account again later.`}
          label={confirmReject.status === 'APPROVED' ? 'Revoke' : 'Reject'}
          busy={busyId === confirmReject.userid}
          onConfirm={() => change(confirmReject, admin.reject)}
          onCancel={() => setConfirmReject(null)}
        />
      )}
    </div>
  )
}

export default AdminApp
