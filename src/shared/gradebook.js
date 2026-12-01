// Shared grade engine. Used by the teacher tab, the student breakdown and the simulator.

export const DEFAULT_CONFIG = {
  passing: 60,
  scale: { factor: 0.05, min: 1, max: 5 },
  periods: [
    {
      id: 'midterm',
      label: 'Midterm',
      weight: 50,
      components: [
        { id: 'mt-cs', label: 'Class Standing', mode: 'points', weight: 40 },
        { id: 'mt-prelim', label: 'Prelim Exam', mode: 'weighted', weight: 20 },
        { id: 'mt-exam', label: 'Midterm Exam', mode: 'weighted', weight: 40 },
      ],
    },
    {
      id: 'final',
      label: 'Final',
      weight: 50,
      components: [
        { id: 'fn-cs', label: 'Class Standing', mode: 'points', weight: 40 },
        { id: 'fn-prefinal', label: 'Prefinal Exam', mode: 'weighted', weight: 20 },
        { id: 'fn-exam', label: 'Final Exam', mode: 'weighted', weight: 40 },
      ],
    },
  ],
}

export const EMPTY_BOOK = { config: DEFAULT_CONFIG, activities: [], scores: {}, extra: {} }

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
export const pct = (n, d) => (d > 0 ? (n / d) * 100 : 0)
export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100
export const fmt = (n) => round2(n).toFixed(2)

const isScore = (v) => typeof v === 'number' && Number.isFinite(v)
const sumBy = (list, fn) => list.reduce((s, x) => s + fn(x), 0)

// A missing score means "not graded yet". It is left out, it is NOT counted as zero.
function computeComponent(comp, activities, scores) {
  const items = activities.filter((a) => a.component === comp.id)
  const graded = items.filter((a) => isScore(scores[a.id]))
  let percent = null

  if (comp.mode === 'points') {
    const max = sumBy(graded, (a) => a.max)
    if (max > 0) percent = pct(sumBy(graded, (a) => scores[a.id]), max)
  } else {
    const weighted = graded.filter((a) => a.weight > 0)
    const totalW = sumBy(weighted, (a) => a.weight)
    if (totalW > 0) percent = sumBy(weighted, (a) => pct(scores[a.id], a.max) * a.weight) / totalW
  }

  return { comp, items, gradedCount: graded.length, pending: items.length - graded.length, percent }
}

function computePeriod(period, activities, scores) {
  const rows = period.components.map((c) => computeComponent(c, activities, scores))
  const counted = rows.filter((r) => r.percent !== null)
  const totalW = sumBy(counted, (r) => r.comp.weight)
  const grade = totalW > 0 ? sumBy(counted, (r) => r.percent * r.comp.weight) / totalW : null
  const complete = rows.length > 0 && rows.every((r) => r.items.length > 0 && r.pending === 0)
  return { period, rows, grade, complete }
}

// Official grade = overall % x factor + additional points, kept between min and max.
export function transmute(overall, config, extra = 0) {
  if (overall === null) return null
  const raw = overall * config.scale.factor + extra
  const official = Math.min(Math.max(raw, config.scale.min), config.scale.max)
  return { raw, official: Math.round((official + 1e-9) * 10) / 10 }
}

export function computeGrade(book, scores = {}, extra = 0) {
  const { config, activities } = book
  const periods = config.periods.map((p) => computePeriod(p, activities, scores))
  const counted = periods.filter((p) => p.grade !== null)
  const totalW = sumBy(counted, (p) => p.period.weight)
  const overall = totalW > 0 ? sumBy(counted, (p) => p.grade * p.period.weight) / totalW : null
  const complete = periods.length > 0 && periods.every((p) => p.complete)
  const t = transmute(overall, config, extra)

  return {
    periods,
    overall,
    extra,
    raw: t ? t.raw : null,
    official: t ? t.official : null,
    complete,
    passed: overall !== null && overall >= config.passing,
    weightsOk: sumBy(config.periods, (p) => p.weight) === 100,
  }
}

export function groupItems(items) {
  const map = new Map()
  items.forEach((a) => {
    const key = a.group || ''
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(a)
  })
  return [...map.entries()]
}

// Simulator: the same math, fed with typed percentages instead of real scores.
// Every component of a period is a plain percentage; weights come from the teacher's config.
export function simulate(config, percents, extra = 0) {
  const periods = config.periods.map((period) => {
    const rows = period.components.map((c) => {
      const v = percents[c.id]
      const percent = v === '' || v === undefined || !Number.isFinite(Number(v)) ? null : Math.min(Math.max(Number(v), 0), 100)
      return { comp: c, percent }
    })
    const counted = rows.filter((r) => r.percent !== null)
    const totalW = sumBy(counted, (r) => r.comp.weight)
    const grade = totalW > 0 ? sumBy(counted, (r) => r.percent * r.comp.weight) / totalW : null
    return { period, rows, grade }
  })
  const counted = periods.filter((p) => p.grade !== null)
  const totalW = sumBy(counted, (p) => p.period.weight)
  const overall = totalW > 0 ? sumBy(counted, (p) => p.grade * p.period.weight) / totalW : null
  const t = transmute(overall, config, extra)
  return { periods, overall, raw: t?.raw ?? null, official: t?.official ?? null, passed: overall !== null && overall >= config.passing }
}