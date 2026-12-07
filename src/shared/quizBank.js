import { useCallback, useEffect, useRef, useState } from 'react'
import { quizBank } from '../api'
import { round2, uid } from './gradebook'

export const QUESTION_TYPES = {
  mcq: 'Multiple choice',
  enum: 'Enumeration',
  ident: 'Identification',
}

const EMPTY = { quizzes: [], attempts: [] }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const normalize = (d) => ({
  quizzes: Array.isArray(d?.quizzes) ? d.quizzes : [],
  attempts: Array.isArray(d?.attempts) ? d.attempts : [],
})

// Works out which server calls are needed to turn `base` into `next`.
function plan(base, next, code, studentId) {
  const calls = []
  if (!studentId && !same(base.quizzes, next.quizzes)) {
    calls.push(() => quizBank.saveQuizzes(code, next.quizzes))
  }
  const before = new Map(base.attempts.map((a) => [a.id, a]))
  next.attempts.forEach((a) => {
    if (!same(before.get(a.id), a)) {
      calls.push(() => (studentId ? quizBank.saveStudentAttempt(studentId, code, a) : quizBank.saveAttempt(code, a)))
    }
    before.delete(a.id)
  })
  if (!studentId) before.forEach((_, id) => calls.push(() => quizBank.deleteAttempt(code, id)))
  return calls
}

// Quizzes live on the server, so every device sees the same data.
// Teacher: useQuizBank(code)  |  Student: useQuizBank(code, studentUserId)
// Returns [bank, update, { loading, error, flush }]. `update(change)` works like before:
// change receives the current bank and returns the new one. Saving happens automatically.
export function useQuizBank(code, studentId, poll = 5000) {
  const key = `${code}|${studentId ?? ''}`
  const [state, setState] = useState({ key: '', bank: EMPTY, loading: true, error: '' })
  const latest = useRef(EMPTY)
  const saved = useRef(EMPTY)
  const dirty = useRef(false)
  const rev = useRef(0)
  const timer = useRef(null)
  const chain = useRef(Promise.resolve())
  const flushRef = useRef(null)

  const load = useCallback(async () => {
    const started = rev.current
    try {
      const data = studentId ? await quizBank.forStudent(studentId, code) : await quizBank.get(code)
      // ignore the answer if something changed locally while it was loading
      if (started !== rev.current || dirty.current) return
      const next = normalize(data)
      saved.current = next
      latest.current = next
      setState((s) =>
        s.key === key && !s.loading && !s.error && same(s.bank, next) ? s : { key, bank: next, loading: false, error: '' },
      )
    } catch (e) {
      setState((s) => ({ ...s, key, loading: false, error: e.message }))
    }
  }, [code, studentId, key])

  const flush = useCallback(() => {
    clearTimeout(timer.current)
    chain.current = chain.current.then(async () => {
      const next = latest.current
      const calls = plan(saved.current, next, code, studentId)
      if (!calls.length) {
        dirty.current = false
        return
      }
      try {
        for (const call of calls) await call()
        saved.current = next
        rev.current += 1
        if (latest.current === next) dirty.current = false
        setState((s) => (s.error ? { ...s, error: '' } : s))
      } catch (e) {
        setState((s) => ({ ...s, error: e.message }))
        timer.current = setTimeout(() => flushRef.current(), 4000)
      }
    })
  }, [code, studentId])

  useEffect(() => {
    flushRef.current = flush
  }, [flush])

  useEffect(() => {
    latest.current = EMPTY
    saved.current = EMPTY
    dirty.current = false
    load()
    const id = setInterval(load, poll)
    return () => clearInterval(id)
  }, [load, poll])

  // save anything still waiting when the page is left or closed
  useEffect(() => {
    const onHide = () => flushRef.current()
    window.addEventListener('pagehide', onHide)
    return () => {
      window.removeEventListener('pagehide', onHide)
      flushRef.current()
    }
  }, [])

  const update = useCallback(
    (change) => {
      const next = change(latest.current)
      latest.current = next
      dirty.current = true
      rev.current += 1
      setState((s) => ({ ...s, key, bank: next, loading: false }))
      clearTimeout(timer.current)
      timer.current = setTimeout(() => flushRef.current(), 400)
      return true
    },
    [key],
  )

  const bank = state.key === key ? state.bank : EMPTY
  return [bank, update, { loading: state.key !== key || state.loading, error: state.error, flush }]
}

// ---------- factories ----------
export function newQuestion(type = 'mcq') {
  const base = { id: uid(), type, text: '', points: 1 }
  if (type === 'mcq') {
    return { ...base, choices: [0, 1, 2, 3].map(() => ({ id: uid(), text: '' })), correct: '' }
  }
  if (type === 'enum') return { ...base, answers: ['', '', ''] }
  return { ...base, answers: [''] }
}

export function changeQuestionType(q, type) {
  if (q.type === type) return q
  const fresh = newQuestion(type)
  return { ...fresh, id: q.id, text: q.text, points: q.points }
}

export function newQuiz() {
  return {
    id: uid(),
    title: '',
    kind: 'Quiz',
    description: '',
    dueDate: '',
    timeLimit: 0,
    status: 'draft',
    showScore: true,
    showAnswers: false,
    questions: [newQuestion('mcq')],
    createdAt: Date.now(),
  }
}

// ---------- scoring ----------
const sum = (list, fn) => list.reduce((s, x) => s + fn(x), 0)
const norm = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').toLowerCase()

export const questionMax = (q) => Number(q.points) || 0
export const quizTotal = (quiz) => round2(sum(quiz.questions, questionMax))
export const isAnswered = (q, ans) => {
  if (q.type === 'enum') return Array.isArray(ans) && ans.some((a) => norm(a))
  return Boolean(norm(ans))
}

export function autoScore(q, ans) {
  const max = questionMax(q)
  if (q.type === 'mcq') return ans && ans === q.correct ? max : 0
  if (q.type === 'ident') {
    const given = norm(ans)
    return given && q.answers.some((a) => norm(a) === given) ? max : 0
  }
  const key = q.answers.map(norm).filter(Boolean)
  if (!key.length) return 0
  const pool = [...key]
  let hit = 0
  ;(Array.isArray(ans) ? ans : []).forEach((a) => {
    const n = norm(a)
    const i = n ? pool.indexOf(n) : -1
    if (i >= 0) {
      pool.splice(i, 1)
      hit += 1
    }
  })
  return round2((max * hit) / key.length)
}

export function questionScore(q, attempt) {
  const manual = attempt.overrides?.[q.id]
  return typeof manual === 'number' ? manual : autoScore(q, attempt.answers?.[q.id])
}

export const attemptScore = (quiz, attempt) => round2(sum(quiz.questions, (q) => questionScore(q, attempt)))

// ---------- display helpers ----------
export function studentAnswerText(q, ans) {
  if (!isAnswered(q, ans)) return 'No answer'
  if (q.type === 'mcq') return q.choices.find((c) => c.id === ans)?.text || 'No answer'
  if (q.type === 'enum') return ans.filter((a) => norm(a)).join(', ')
  return String(ans)
}

export function correctAnswerText(q) {
  if (q.type === 'mcq') return q.choices.find((c) => c.id === q.correct)?.text || 'Not set'
  const list = q.answers.filter((a) => norm(a))
  if (!list.length) return 'Not set'
  return q.type === 'enum' ? list.join(', ') : list.join('  /  ')
}

export function validateQuiz(quiz) {
  const problems = []
  if (!quiz.title.trim()) problems.push({ qid: null, message: 'Give the quiz a title.' })
  if (!quiz.questions.length) problems.push({ qid: null, message: 'Add at least one question.' })
  quiz.questions.forEach((q, i) => {
    const n = i + 1
    const add = (message) => problems.push({ qid: q.id, message: `Question ${n}: ${message}` })
    if (!q.text.trim()) add('write the question.')
    if (!(Number(q.points) > 0)) add('points must be more than 0.')
    if (q.type === 'mcq') {
      const filled = q.choices.filter((c) => c.text.trim())
      if (filled.length < 2) add('needs at least 2 choices.')
      if (!q.correct || !filled.some((c) => c.id === q.correct)) add('mark the correct choice.')
    } else if (!q.answers.some((a) => norm(a))) {
      add(q.type === 'enum' ? 'type the correct items.' : 'type the correct answer.')
    }
  })
  return problems
}

export const findAttempt = (bank, quizId, studentId) =>
  bank.attempts.find((a) => a.quizId === quizId && a.studentId === studentId)