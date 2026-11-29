const SUFFIX = /^(jr|sr|ii|iii|iv)\.?$/i

export function todayLocal() {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export function formatDate(value) {
  if (!value) return 'No date'
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function formatDateTime(value) {
  if (!value) return ''
  return new Date(value.slice(0, 19)).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

export function detail(r) {
  return (
    [r.student?.program, r.student?.yearlevel ? `Year ${r.student.yearlevel}` : ''].filter(Boolean).join(' · ') ||
    r.student?.user?.username ||
    ''
  )
}

export function nameParts(fullname) {
  const name = (fullname || '').trim()
  if (name.includes(',')) {
    const [last, ...rest] = name.split(',')
    return { last: last.trim(), first: rest.join(',').trim() }
  }
  const words = name.split(/\s+/).filter(Boolean)
  if (words.length < 2) return { last: name, first: '' }
  let suffix = ''
  if (words.length > 2 && SUFFIX.test(words[words.length - 1])) suffix = ` ${words.pop()}`
  const last = words.pop()
  return { last, first: `${words.join(' ')}${suffix}` }
}

export function byLastName(a, b) {
  const x = nameParts(a.student.user.fullname)
  const y = nameParts(b.student.user.fullname)
  const opts = { sensitivity: 'base' }
  return x.last.localeCompare(y.last, undefined, opts) || x.first.localeCompare(y.first, undefined, opts)
}

export function lastFirst(fullname) {
  const { last, first } = nameParts(fullname)
  return first ? `${last}, ${first}` : last
}