import { useCallback, useState } from 'react'
import { gradebook } from '../../api'
import { LIVE, useLoad } from '../../shared/useLoad'
import { computeGrade, groupItems, pct, simulate } from '../../shared/gradebook'
import './Grades.css'

const tone = (p) => (p === null ? 'gray' : p >= 75 ? 'green' : p >= 60 ? 'amber' : 'red')
const num = (v) => String(Math.round(v * 100) / 100)

function Bar({ value }) {
  return (
    <span className="gb-bar">
      <span className={`gb-bar-fill gb-${tone(value)}`} style={{ width: `${Math.min(100, value ?? 0)}%` }} />
    </span>
  )
}

function ItemRow({ item, score, weightPct }) {
  const graded = typeof score === 'number'
  const p = graded ? pct(score, item.max) : null
  return (
    <tr>
      <td>{item.name}</td>
      <td className="gb-num gb-score">{graded ? num(score) : '—'}</td>
      <td className="gb-num">{num(item.max)}</td>
      <td className="gb-pct">
        <Bar value={p} />
        <b className={`gb-t-${tone(p)}`}>{p === null ? '—' : `${p.toFixed(1)}%`}</b>
      </td>
      {weightPct !== null && <td className="gb-num">{weightPct}%</td>}
    </tr>
  )
}

function ComponentBlock({ row, scores }) {
  const { comp, items, percent } = row
  const weighted = comp.mode === 'weighted'
  const graded = items.filter((a) => typeof scores[a.id] === 'number')
  const got = graded.reduce((s, a) => s + scores[a.id], 0)
  const max = graded.reduce((s, a) => s + a.max, 0)
  const totalW = items.reduce((s, a) => s + (a.weight || 0), 0)

  return (
    <section className={`gb-comp ${weighted ? 'gb-comp-exam' : ''}`}>
      <header>
        <h3>{comp.label}</h3>
        <span>{comp.weight}% of period</span>
      </header>

      {items.length === 0 ? (
        <p className="gb-empty">Nothing posted yet.</p>
      ) : (
        groupItems(items).map(([group, list]) => {
          const g = list.filter((a) => typeof scores[a.id] === 'number')
          const gGot = g.reduce((s, a) => s + scores[a.id], 0)
          const gMax = g.reduce((s, a) => s + a.max, 0)
          return (
            <div key={group} className="gb-table-wrap">
              {group && (
                <div className="gb-group">
                  <b>{group}</b>
                  <span>{gMax > 0 ? `${num(gGot)} / ${num(gMax)} (${pct(gGot, gMax).toFixed(1)}%)` : 'Not graded'}</span>
                </div>
              )}
              <table className="gb-table">
                <thead>
                  <tr>
                    <th>Activity</th>
                    <th className="gb-num">Score</th>
                    <th className="gb-num">Max</th>
                    <th>%</th>
                    {weighted && <th className="gb-num">Weight</th>}
                  </tr>
                </thead>
                <tbody>
                  {list.map((a) => (
                    <ItemRow key={a.id} item={a} score={scores[a.id]} weightPct={weighted && totalW > 0 ? Math.round(((a.weight || 0) / totalW) * 100) : null} />
                  ))}
                </tbody>
              </table>
            </div>
          )
        })
      )}

      <footer className={`gb-total gb-bg-${tone(percent)}`}>
        <span>{comp.label} total</span>
        <b>
          {percent === null
            ? 'Not graded yet'
            : weighted
              ? `${percent.toFixed(1)}%`
              : `${num(got)} / ${num(max)} · ${percent.toFixed(1)}%`}
        </b>
      </footer>
    </section>
  )
}

function Breakdown({ book, result, scores }) {
  const [closed, setClosed] = useState({})
  const { config } = book
  const status = result.overall === null ? null : result.complete ? (result.passed ? 'PASSED' : 'FAILED') : result.passed ? 'ON TRACK' : 'AT RISK'

  return (
    <>
      <div className="gb-periods">
        {result.periods.map(({ period, rows, grade }) => {
          const open = !closed[period.id]
          return (
            <article key={period.id} className="gb-period">
              <button type="button" className="gb-period-head" aria-expanded={open} onClick={() => setClosed({ ...closed, [period.id]: open })}>
                <strong>{period.label} Period</strong>
                <span className="gb-chip">{grade === null ? 'Not graded' : `Grade: ${grade.toFixed(1)}%`}</span>
                <span className={open ? 'gb-caret open' : 'gb-caret'}>▾</span>
              </button>
              {open && (
                <div className="gb-period-body">
                  {rows.length === 0 && <p className="gb-empty">No components set up for this period.</p>}
                  {rows.map((row) => (
                    <ComponentBlock key={row.comp.id} row={row} scores={scores} />
                  ))}
                </div>
              )}
            </article>
          )
        })}
      </div>

      <section className="gb-summary">
        <h2>Grade Summary</h2>
        {result.periods.map(({ period, grade }) => (
          <div key={period.id} className="gb-sum-row">
            <span>{period.label} Grade</span>
            <b>{grade === null ? '—' : `${grade.toFixed(2)}%`}</b>
          </div>
        ))}
        <div className="gb-sum-row">
          <span>Overall grade</span>
          <b>{result.overall === null ? '—' : `${result.overall.toFixed(2)}%`}</b>
        </div>
        {result.extra > 0 && (
          <div className="gb-sum-row">
            <span>Additional points</span>
            <b>+{num(result.extra)}</b>
          </div>
        )}
        <div className="gb-final">
          <small>FINAL GRADE</small>
          <div className="gb-final-num">{result.official === null ? '—' : result.official.toFixed(1)}</div>
          <p>Official transmuted grade ({config.scale.max} = best, {config.scale.min} = fail)</p>
          {status && <span className={`gb-status gb-status-${status.replace(' ', '-').toLowerCase()}`}>{status}</span>}
          {!result.complete && result.overall !== null && <p className="gb-note">Based on the work graded so far. This can still change.</p>}
        </div>
      </section>
    </>
  )
}

function Simulator({ book, actual }) {
  const { config } = book
  const [vals, setVals] = useState({})
  const [extra, setExtra] = useState('')
  const sim = simulate(config, vals, Number(extra) || 0)

  const setVal = (id, v) => setVals({ ...vals, [id]: v })
  const useMine = () => {
    const next = {}
    actual.periods.forEach((p) =>
      p.rows.forEach((r) => {
        if (r.percent !== null) next[r.comp.id] = String(Math.round(r.percent * 100) / 100)
      }),
    )
    setVals(next)
    setExtra(actual.extra ? String(actual.extra) : '')
  }

  const status = sim.official === null ? null : sim.passed ? 'PASSED' : 'FAILED'

  return (
    <div className="gb-sim">
      <div className="gb-sim-note">
        <b>Note:</b> This is only a simulation. It does not change your official grade. Type the percentage you expect
        for each part and see the result right away.
      </div>

      <div className="gb-sim-bar">
        <span className="gb-chip">Passing score: {config.passing}%</span>
        <button type="button" className="gb-btn" onClick={useMine}>
          Use my current grades
        </button>
        <button type="button" className="gb-btn gb-btn-ghost" onClick={() => { setVals({}); setExtra('') }}>
          Clear
        </button>
      </div>

      <div className="gb-sim-grid">
        <div className="gb-sim-inputs">
          {config.periods.map((p) => (
            <fieldset key={p.id} className="gb-card">
              <legend>{p.label} scores (%)</legend>
              {p.components.map((c) => (
                <label key={c.id} className="gb-field">
                  <span>
                    {c.label} <small>({c.weight}%)</small>
                  </span>
                  <input type="number" min="0" max="100" step="any" inputMode="decimal" placeholder="0 – 100" value={vals[c.id] ?? ''} onChange={(e) => setVal(c.id, e.target.value)} />
                </label>
              ))}
            </fieldset>
          ))}
          <fieldset className="gb-card">
            <legend>Additional points</legend>
            <label className="gb-field">
              <span>Bonus added to the final grade</span>
              <input type="number" step="0.01" placeholder="0" value={extra} onChange={(e) => setExtra(e.target.value)} />
            </label>
          </fieldset>
        </div>

        <div className="gb-sim-results">
          {sim.periods.map(({ period, rows, grade }) => (
            <div key={period.id} className="gb-card">
              <div className="gb-sim-head">
                <b>{period.label} Grade Breakdown</b>
                <span className={`gb-chip gb-chip-${tone(grade)}`}>{grade === null ? '—' : `${grade.toFixed(2)}%`}</span>
              </div>
              <table className="gb-table">
                <tbody>
                  {rows.map(({ comp, percent }) => (
                    <tr key={comp.id}>
                      <td>{comp.label}</td>
                      <td className="gb-mono">{percent === null ? '—' : `${percent.toFixed(2)} × ${comp.weight}%`}</td>
                      <td className="gb-num">{percent === null ? '—' : `${((percent * comp.weight) / 100).toFixed(2)}%`}</td>
                    </tr>
                  ))}
                  <tr className="gb-row-total">
                    <td colSpan="2">{period.label} Grade</td>
                    <td className="gb-num">{grade === null ? '—' : `${grade.toFixed(2)}%`}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ))}

          <div className="gb-card gb-official">
            <small>OFFICIAL GRADE (TRANSMUTED)</small>
            <div className="gb-official-row">
              <span className={`gb-official-num gb-t-${sim.official === null ? 'gray' : sim.passed ? 'green' : 'red'}`}>
                {sim.official === null ? '—' : sim.official.toFixed(1)}
              </span>
              {status && <span className={`gb-status gb-status-${status.toLowerCase()}`}>{status}</span>}
            </div>
            <p className="gb-mono">
              {sim.overall === null
                ? 'Enter at least one percentage.'
                : `Overall ${sim.overall.toFixed(2)}% × ${config.scale.factor}${Number(extra) ? ` + ${Number(extra)}` : ''} = ${sim.raw.toFixed(4)}`}
            </p>
            <p className="gb-hint">
              Scale: {config.scale.min} (fail) → 3.0 (passing at {config.passing}%) → {config.scale.max} (best at 100%)
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function Grades({ user, course, onNavigate }) {
  const code = course.coursecode
  const [tab, setTab] = useState('breakdown')
  const load = useCallback(() => gradebook.forStudent(user.userid, code), [user.userid, code])
  const { data, error, loading } = useLoad(load, LIVE)

  const ready = data && data.published
  const scores = ready ? data.scores || {} : {}
  const book = ready ? { config: data.config, activities: data.activities || [] } : null
  const result = ready ? computeGrade(book, scores, Number(data.extra) || 0) : null

  return (
    <div className="sp-page gb">
      <div className="sp-head">
        <h1>My Grades</h1>
        <p>{course.title}. Updates appear as soon as your teacher posts them.</p>
      </div>

      {error && <div className="sp-alert">{error}</div>}

      <div className="gb-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'breakdown'} className={tab === 'breakdown' ? 'on' : ''} onClick={() => setTab('breakdown')}>
          Grade Breakdown
        </button>
        <button type="button" role="tab" aria-selected={tab === 'simulator'} className={tab === 'simulator' ? 'on' : ''} onClick={() => setTab('simulator')}>
          Grade Computation
        </button>
      </div>

      {loading && <div className="sp-card">Loading your grades...</div>}

      {!loading && !error && !ready && (
        <div className="sp-card gb-empty-card">
          <h2>No grades yet</h2>
          <p className="sp-muted">Your teacher has not set up the grading for this class. Check back soon.</p>
        </div>
      )}

      {ready && tab === 'breakdown' && <Breakdown book={book} result={result} scores={scores} />}
      {ready && tab === 'simulator' && <Simulator book={book} actual={result} />}

      {ready && (
        <p className="sp-muted sp-mt">
          Something look wrong?{' '}
          <button type="button" className="sp-link" onClick={() => onNavigate('concerns')}>
            Send a grade concern
          </button>
        </p>
      )}
    </div>
  )
}

export default Grades