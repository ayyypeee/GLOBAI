export const GRADE_COLUMNS = ['Quizzes', 'Activities', 'Midterm', 'Finals']

export function scoreMap(list = []) {
  const map = {}
  list.forEach((g) => {
    if (typeof g.score === 'number') map[g.category] = g.score
  })
  return map
}

export function finalGrade(scores) {
  const values = GRADE_COLUMNS.map((c) => scores[c]).filter((v) => typeof v === 'number')
  if (values.length === 0) return null
  return values.reduce((sum, v) => sum + v, 0) / values.length
}

export function fmt(value) {
  if (value === null || value === undefined) return '—'
  return String(Math.round(value * 100) / 100)
}

export function gradeTone(value) {
  if (value === null || value === undefined) return 'gray'
  if (value >= 75) return 'green'
  if (value >= 60) return 'amber'
  return 'red'
}

export function attendanceStats(records = []) {
  const count = (status) => records.filter((a) => a.status === status).length
  const present = count('PRESENT')
  const late = count('LATE')
  const absent = count('ABSENT')
  const total = present + late + absent
  return { present, late, absent, total, rate: total === 0 ? null : Math.round(((present + late) / total) * 100) }
}