import { useCallback, useState } from 'react'
import { gradebook } from '../../api'
import { LIVE, useLoad } from '../../shared/useLoad'
import { computeGrade, groupItems, pct, simulate } from '../../shared/gradebook'
import './Grades.css'

const tone = (p) =>
  !Number.isFinite(p) ? 'gray' : p >= 75 ? 'green' : p >= 60 ? 'amber' : 'red'

const num = (v) => String(Math.round(v * 100) / 100)

function Bar({ value }) {
  const percent = Number.isFinite(value)
    ? Math.max(0, Math.min(100, value))
    : 0

  return (
    <span
      className={`gb-segments gb-segment-${tone(value)}`}
      role="img"
      aria-label={Number.isFinite(value) ? `${value.toFixed(1)}%` : 'Not graded'}
    >
      {Array.from({ length: 10 }, (_, i) => {
        const fill = Math.max(0, Math.min(10, percent - i * 10)) * 10

        return (
          <span className="gb-segment" key={i}>
            <span
              className="gb-segment-fill"
              style={{ width: `${fill}%` }}
            />
          </span>
        )
      })}
    </span>
  )
}

/* ---------- assessment row ---------- */

function ItemRow({ item, score, weightPct }) {
  const graded = typeof score === 'number' && Number.isFinite(score)
  const p = graded ? pct(score, item.max) : null

  return (
    <div className="gb-assessment-row">
      <div className="gb-assessment-info">
        <strong>{item.name}</strong>
        <span>
          {graded ? `${num(score)} / ${num(item.max)}` : 'Not graded yet'}
        </span>
      </div>

      <Bar value={p} />

      <b className={`gb-assessment-percent gb-t-${tone(p)}`}>
        {p === null ? '—' : `${p.toFixed(1)}%`}
      </b>

      {weightPct !== null && (
        <span className="gb-assessment-weight">
          Weight: {weightPct}%
        </span>
      )}
    </div>
  )
}

/* ---------- component breakdown ---------- */

function ComponentBlock({ row, scores }) {
  const { comp, items, percent } = row
  const weighted = comp.mode === 'weighted'

  const graded = items.filter(
    (a) => typeof scores[a.id] === 'number'
  )

  const got = graded.reduce((s, a) => s + scores[a.id], 0)
  const max = graded.reduce((s, a) => s + a.max, 0)

  const totalW = items.reduce(
    (s, a) => s + (a.weight || 0), 0
  )

  return (
    <section className={`gb-comp ${weighted ? 'gb-comp-exam' : ''}`}>
      <header className="gb-comp-head">
        <h3>{comp.label}</h3>
        <span>{comp.weight}% of period</span>
      </header>

      {items.length === 0 ? (
        <p className="gb-empty">Nothing posted yet.</p>
      ) : (
        groupItems(items).map(([group, list]) => {
          const g = list.filter(
            (a) => typeof scores[a.id] === 'number'
          )

          const gGot = g.reduce((s, a) => s + scores[a.id], 0)
          const gMax = g.reduce((s, a) => s + a.max, 0)

          return (
            <div
              key={group || 'ungrouped'}
              className="gb-assessment-group"
            >
              {group && (
                <div className="gb-group">
                  <b>{group}</b>
                  <span>
                    {gMax > 0
                      ? `${num(gGot)} / ${num(gMax)} (${pct(gGot, gMax).toFixed(1)}%)`
                      : 'Not graded'}
                  </span>
                </div>
              )}

              <div className="gb-assessment-list">
                {list.map((a) => (
                  <ItemRow
                    key={a.id}
                    item={a}
                    score={scores[a.id]}
                    weightPct={
                      weighted && totalW > 0
                        ? Math.round(
                            ((a.weight || 0) / totalW) * 100
                          )
                        : null
                    }
                  />
                ))}
              </div>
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

/* ---------- grade overview and assessment matrix ---------- */

function GradeOverview({ book, result, scores }) {
  const { config, activities } = book

  const gradedCount = activities.filter(
    (item) => typeof scores[item.id] === 'number'
  ).length

  const progress = activities.length
    ? (gradedCount / activities.length) * 100
    : 0

  const midterm = result.periods.find(({ period }) =>
    period.label.toLowerCase().includes('midterm')
  ) || result.periods[0]

  const finalPeriod =
    result.periods.find(
      ({ period }) => period.label.trim().toLowerCase() === 'final'
    ) ||
    result.periods.find(
      ({ period }) =>
        period.label.toLowerCase().includes('final') &&
        !period.label.toLowerCase().includes('pre')
    ) ||
    result.periods[result.periods.length - 1]

  const assessmentRows = activities.map((item) => {
    const period = config.periods.find((entry) =>
      entry.components.some(
        (component) => component.id === item.component
      )
    )

    const component = period?.components.find(
      (entry) => entry.id === item.component
    )

    const componentActivities = activities.filter(
      (entry) => entry.component === item.component
    )

    const denominator = component?.mode === 'weighted'
      ? componentActivities.reduce(
          (sum, entry) => sum + (Number(entry.weight) || 0), 0
        )
      : componentActivities.reduce(
          (sum, entry) => sum + (Number(entry.max) || 0), 0
        )

    const numerator = component?.mode === 'weighted'
      ? Number(item.weight) || 0
      : Number(item.max) || 0

    const share = denominator > 0 ? numerator / denominator : 0

    const weight = period && component
      ? (period.weight * component.weight * share) / 100
      : 0

    const score = scores[item.id]
    const percentage = typeof score === 'number'
      ? pct(score, item.max)
      : null

    return {
      ...item,
      periodLabel: period ? `${period.label} Period` : '—',
      weight,
      score,
      percentage,
    }
  })

  const formatWeight = (value) =>
    `${Number((Math.round(value * 10) / 10).toFixed(1))}%`

  const metrics = [
    {
      label: 'Current GPA',
      value: result.official === null
        ? '—'
        : result.official.toFixed(1),
      detail: `Official scale · ${config.scale.min}–${config.scale.max}`,
      tone: 'blue',
      icon: <path d="M4 19V5m0 14h16M7 15l3-4 3 2 5-7" />,
    },
    {
      label: 'Midterm Grade',
      value:
        midterm?.grade === null || midterm?.grade === undefined
          ? '—'
          : `${midterm.grade.toFixed(1)}%`,
      detail: midterm?.period.label || 'Midterm period',
      tone: 'green',
      icon: <path d="m5 12 4 4L19 6" />,
    },
    {
      label: 'Final Grade',
      value:
        finalPeriod?.grade === null ||
        finalPeriod?.grade === undefined
          ? '—'
          : `${finalPeriod.grade.toFixed(1)}%`,
      detail: finalPeriod?.period.label || 'Final period',
      tone: 'red',
      icon: (
        <path d="M7 3v3m10-3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13H4V6a1 1 0 0 1 1-1Z" />
      ),
    },
    {
      label: 'Overall Progress',
      value: activities.length
        ? `${progress.toFixed(1)}%`
        : '—',
      detail: activities.length
        ? `${gradedCount} of ${activities.length} assessments graded`
        : 'No assessments posted yet',
      tone: 'green',
      icon: <path d="M4 17V7m5 10V4m5 13v-6m5 6V9" />,
    },
  ]

  return (
    <section className="gb-overview" aria-label="Grade summary">
      <div className="gb-metrics">
        {metrics.map((metric) => (
          <article className="gb-metric" key={metric.label}>
            <div className="gb-metric-copy">
              <span className="gb-metric-label">{metric.label}</span>
              <strong className="gb-metric-value">{metric.value}</strong>
              <span className="gb-metric-detail">{metric.detail}</span>
            </div>

            <span
              className={`gb-metric-icon gb-metric-${metric.tone}`}
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {metric.icon}
              </svg>
            </span>
          </article>
        ))}
      </div>

      {/* Assessment Matrix */}
      <section className="gb-matrix-card">
        <div className="gb-matrix-head">
          <div>
            <h2>Assessment Matrix</h2>
            <p>Scores and completion status for every posted assessment.</p>
          </div>
        </div>

        <div className="gb-matrix-wrap">
          <table className="gb-matrix">
            <thead>
              <tr>
                <th>Assessment Name</th>
                <th>Period</th>
                <th className="gb-matrix-number">Score</th>
                <th className="gb-matrix-number">Weight</th>
                <th className="gb-matrix-number">Percentage</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {assessmentRows.length === 0 ? (
                <tr>
                  <td className="gb-matrix-empty" colSpan="6">
                    No assessments have been posted yet.
                  </td>
                </tr>
              ) : (
                assessmentRows.map((item) => (
                  <tr key={item.id}>
                    <td className="gb-matrix-name">{item.name}</td>
                    <td>{item.periodLabel}</td>
                    <td className="gb-matrix-number">
                      {typeof item.score === 'number'
                        ? `${num(item.score)} / ${num(item.max)}`
                        : '—'}
                    </td>
                    <td className="gb-matrix-number">
                      {formatWeight(item.weight)}
                    </td>
                    <td className="gb-matrix-number">
                      {item.percentage === null
                        ? '—'
                        : `${item.percentage.toFixed(1)}%`}
                    </td>
                    <td>
                      <span
                        className={`gb-matrix-status ${
                          item.percentage === null ? 'pending' : 'completed'
                        }`}
                      >
                        <span />
                        {item.percentage === null ? 'Pending' : 'Completed'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="gb-matrix-foot">
          <span>{gradedCount} completed</span>
          <span>{activities.length - gradedCount} pending</span>
          {result.extra > 0 && (
            <span>Additional points: +{num(result.extra)}</span>
          )}
        </div>
      </section>
    </section>
  )
}

/* ---------- detailed breakdown ---------- */

function Breakdown({ book, result, scores }) {
  const [closed, setClosed] = useState({})

  return (
    <>
      <GradeOverview book={book} result={result} scores={scores} />

      <section className="gb-details">
        <div className="gb-details-heading">
          <div>
            <h2>Detailed Grade Breakdown</h2>
            <p>Expand each period to see how your grade is computed.</p>
          </div>

          <span
            className={`gb-status ${
              result.overall === null
                ? 'gb-status-pending'
                : result.complete
                  ? result.passed
                    ? 'gb-status-passed'
                    : 'gb-status-failed'
                  : result.passed
                    ? 'gb-status-on-track'
                    : 'gb-status-at-risk'
            }`}
          >
            {result.overall === null
              ? 'NO GRADES'
              : result.complete
                ? result.passed
                  ? 'PASSED'
                  : 'FAILED'
                : result.passed
                  ? 'ON TRACK'
                  : 'AT RISK'}
          </span>
        </div>

        <div className="gb-periods">
          {result.periods.map(({ period, rows, grade }) => {
            const open = !closed[period.id]

            return (
              <article key={period.id} className="gb-period">
                <button
                  type="button"
                  className="gb-period-head"
                  aria-expanded={open}
                  onClick={() =>
                    setClosed({ ...closed, [period.id]: open })
                  }
                >
                  <strong>{period.label} Period</strong>

                  <span className="gb-chip">
                    {grade === null
                      ? 'Not graded'
                      : `Grade: ${grade.toFixed(1)}%`}
                  </span>

                  <span className={open ? 'gb-caret open' : 'gb-caret'}>
                    ▾
                  </span>
                </button>

                {open && (
                  <div className="gb-period-body">
                    {rows.length === 0 && (
                      <p className="gb-empty">
                        No components set up for this period.
                      </p>
                    )}

                    {rows.map((row) => (
                      <ComponentBlock
                        key={row.comp.id}
                        row={row}
                        scores={scores}
                      />
                    ))}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </section>
    </>
  )
}

/* ---------- grade simulator ---------- */

function Simulator({ book, actual }) {
  const { config } = book
  const [vals, setVals] = useState({})
  const [extra, setExtra] = useState('')

  const sim = simulate(config, vals, Number(extra) || 0)

  const setVal = (id, v) =>
    setVals({ ...vals, [id]: v })

  const useMine = () => {
    const next = {}

    actual.periods.forEach((p) =>
      p.rows.forEach((r) => {
        if (r.percent !== null) {
          next[r.comp.id] = String(
            Math.round(r.percent * 100) / 100
          )
        }
      })
    )

    setVals(next)
    setExtra(actual.extra ? String(actual.extra) : '')
  }

  const status =
    sim.official === null ? null : sim.passed ? 'PASSED' : 'FAILED'

  return (
    <div className="gb-sim">
      <div className="gb-sim-note">
        <b>Note:</b> This is only a simulation. It does not change your
        official grade. Type the percentage you expect for each part
        and see the result right away.
      </div>

      <div className="gb-sim-bar">
        <span className="gb-chip">
          Passing score: {config.passing}%
        </span>

        <button type="button" className="gb-btn" onClick={useMine}>
          Use my current grades
        </button>

        <button
          type="button"
          className="gb-btn gb-btn-ghost"
          onClick={() => {
            setVals({})
            setExtra('')
          }}
        >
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

                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    inputMode="decimal"
                    placeholder="0 – 100"
                    value={vals[c.id] ?? ''}
                    onChange={(e) => setVal(c.id, e.target.value)}
                  />
                </label>
              ))}
            </fieldset>
          ))}

          <fieldset className="gb-card">
            <legend>Additional points</legend>

            <label className="gb-field">
              <span>Bonus added to the final grade</span>
              <input
                type="number"
                step="0.01"
                placeholder="0"
                value={extra}
                onChange={(e) => setExtra(e.target.value)}
              />
            </label>
          </fieldset>
        </div>

        <div className="gb-sim-results">
          {sim.periods.map(({ period, rows, grade }) => (
            <div key={period.id} className="gb-card">
              <div className="gb-sim-head">
                <b>{period.label} Grade Breakdown</b>

                <span className={`gb-chip gb-chip-${tone(grade)}`}>
                  {grade === null ? '—' : `${grade.toFixed(2)}%`}
                </span>
              </div>

              <table className="gb-table">
                <tbody>
                  {rows.map(({ comp, percent }) => (
                    <tr key={comp.id}>
                      <td>{comp.label}</td>
                      <td className="gb-mono">
                        {percent === null
                          ? '—'
                          : `${percent.toFixed(2)} × ${comp.weight}%`}
                      </td>
                      <td className="gb-num">
                        {percent === null
                          ? '—'
                          : `${((percent * comp.weight) / 100).toFixed(2)}%`}
                      </td>
                    </tr>
                  ))}

                  <tr className="gb-row-total">
                    <td colSpan="2">{period.label} Grade</td>
                    <td className="gb-num">
                      {grade === null ? '—' : `${grade.toFixed(2)}%`}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          ))}

          <div className="gb-card gb-official">
            <small>OFFICIAL GRADE (TRANSMUTED)</small>

            <div className="gb-official-row">
              <span
                className={`gb-official-num gb-t-${
                  sim.official === null ? 'gray' : sim.passed ? 'green' : 'red'
                }`}
              >
                {sim.official === null ? '—' : sim.official.toFixed(1)}
              </span>

              {status && (
                <span className={`gb-status gb-status-${status.toLowerCase()}`}>
                  {status}
                </span>
              )}
            </div>

            <p className="gb-mono">
              {sim.overall === null
                ? 'Enter at least one percentage.'
                : `Overall ${sim.overall.toFixed(2)}% × ${config.scale.factor}${
                    Number(extra) ? ` + ${Number(extra)}` : ''
                  } = ${sim.raw.toFixed(4)}`}
            </p>

            <p className="gb-hint">
              Scale: {config.scale.min} (fail) → 3.0
              (passing at {config.passing}%) → {config.scale.max}
              (best at 100%)
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------- main grades page ---------- */

function Grades({ user, course, onNavigate }) {
  const code = course.coursecode
  const [tab, setTab] = useState('breakdown')

  const load = useCallback(
    () => gradebook.forStudent(user.userid, code),
    [user.userid, code]
  )

  const { data, error, loading } = useLoad(load, LIVE)

  const ready = data && data.published
  const scores = ready ? data.scores || {} : {}

  const book = ready
    ? {
        config: data.config,
        activities: data.activities || [],
      }
    : null

  const result = ready
    ? computeGrade(book, scores, Number(data.extra) || 0)
    : null

  return (
    <div className="sp-page gb">
      <div className="sp-head">
        <h1>My Grades</h1>
        <p>
          {course.title}. Updates appear as soon as your teacher posts them.
        </p>

        <nav className="gb-breadcrumb" aria-label="Breadcrumb">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
          >
            Home
          </button>
          <span>›</span>
          <span>{course.coursecode}</span>
          <span>›</span>
          <span>{course.title}</span>
          <span>›</span>
          <strong>My Grades</strong>
        </nav>
      </div>

      {error && <div className="sp-alert">{error}</div>}

      <div className="gb-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'breakdown'}
          className={tab === 'breakdown' ? 'on' : ''}
          onClick={() => setTab('breakdown')}
        >
          Grade Breakdown
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'simulator'}
          className={tab === 'simulator' ? 'on' : ''}
          onClick={() => setTab('simulator')}
        >
          Grade Computation
        </button>
      </div>

      {loading && (
        <div className="sp-card">Loading your grades...</div>
      )}

      {!loading && !error && !ready && (
        <div className="sp-card gb-empty-card">
          <h2>No grades yet</h2>
          <p className="sp-muted">
            Your teacher has not set up the grading for this class.
            Check back soon.
          </p>
        </div>
      )}

      {ready && tab === 'breakdown' && (
        <Breakdown book={book} result={result} scores={scores} />
      )}

      {ready && tab === 'simulator' && (
        <Simulator book={book} actual={result} />
      )}

      {ready && (
        <p className="sp-muted sp-mt">
          Something look wrong?{' '}
          <button
            type="button"
            className="sp-link"
            onClick={() => onNavigate('concerns')}
          >
            Send a grade concern
          </button>
        </p>
      )}
    </div>
  )
}

export default Grades