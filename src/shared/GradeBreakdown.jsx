import { useState } from 'react'
import { groupItems, num, pct, tone } from './gradebook'
import './gradeBreakdown.css'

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


function DetailedBreakdown({ result, scores }) {
  const [closed, setClosed] = useState({})

  return (
    <section className="gb-details">
        <div className="gb-details-heading">
          <div>
            <h2>Detailed Grade Breakdown</h2>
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
  )
}

export default DetailedBreakdown
