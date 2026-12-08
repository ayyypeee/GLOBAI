const BASE = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:8080`

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

function fallbackMessage(status) {
  if (status === 401) return 'Incorrect username or password.'
  if (status === 403) return 'You are not allowed to do that.'
  if (status === 404) return 'We could not find what you asked for.'
  if (status >= 500) return 'The server had a problem. Please try again in a moment.'
  return 'Something went wrong. Please try again.'
}

const TOKEN_KEY = 'globai-token'
let onUnauthorized = null

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    return
  }
}

// called when the server says the saved login is missing or expired
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

const PUBLIC_PATHS = ['/user/api/login', '/user/api/postNewUser']

async function request(path, options = {}) {
  const token = getToken()
  const headers = { ...(options.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }
  let res
  try {
    res = await fetch(`${BASE}${path}`, { ...options, headers })
  } catch {
    throw new ApiError('Cannot reach the server. Is the backend running?', 0)
  }
  if (res.status === 401 && token && !PUBLIC_PATHS.includes(path) && onUnauthorized) {
    onUnauthorized()
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    // the backend sends "message"; "detail" and "error" are fallbacks for framework error bodies
    const text = data.message || data.detail || (typeof data.error === 'string' && data.status !== undefined ? '' : data.error)
    throw new ApiError(text || fallbackMessage(res.status), res.status)
  }
  return res
}

function read(path) {
  return request(path).then((res) => res.json())
}

function send(method, path, body) {
  return request(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).then((res) => res.json())
}

function remove(path) {
  return request(path, { method: 'DELETE' }).then((res) => res.text())
}

const enc = encodeURIComponent

export const login = (username, password) =>
  send('POST', '/user/api/login', { username, password }).then(({ token, ...user }) => {
    setToken(token)
    return user
  })

export const register = (user) => send('POST', '/user/api/postNewUser', user)

export const getUser = (userid) => read(`/user/api/getUser/${userid}`)

export const courses = {
  byTeacher: (userid) => read(`/course/api/getCoursesByTeacher/${userid}`),
  create: (userid, course) => send('POST', `/course/api/postCourse?userid=${userid}`, course),
  update: (code, course) => send('PUT', `/course/api/putCourse/${enc(code)}`, course),
  remove: (code) => remove(`/course/api/deleteCourse/${enc(code)}`),
}

export const enrollments = {
  byStudent: (userid) => read(`/enrollment/api/getEnrollmentsByStudent/${userid}`),
  byTeacher: (userid) => read(`/enrollment/api/getEnrollmentsByTeacher/${userid}`),
  countByCourse: (code) => read(`/enrollment/api/countByCourse/${enc(code)}`),
  join: (userid, code) => send('POST', `/enrollment/api/joinCourse?userid=${userid}&code=${enc(code)}`),
  remove: (id) => remove(`/enrollment/api/deleteEnrollment/${id}`),
}

export const attendance = {
  byCourse: (code) => read(`/attendance/api/getAttendanceByCourse/${enc(code)}`),
  byStudent: (userid, code) => read(`/attendance/api/getAttendanceByStudent/${userid}/${enc(code)}`),
  save: (body) => send('POST', '/attendance/api/saveSession', body),
}

export const grades = {
  byCourse: (code) => read(`/grade/api/getGradesByCourse/${enc(code)}`),
  byStudent: (userid, code) => read(`/grade/api/getGradesByStudent/${userid}/${enc(code)}`),
  save: (body) => send('POST', '/grade/api/saveGrade', body),
}

export const quizzes = {
  byCourse: (code) => read(`/quiz/api/getQuizzesByCourse/${enc(code)}`),
  byStudent: (userid, code) => read(`/quiz/api/getQuizzesByStudent/${userid}/${enc(code)}`),
  results: (code) => read(`/quiz/api/getResultsByCourse/${enc(code)}`),
  create: (body) => send('POST', '/quiz/api/postQuiz', body),
  update: (id, body) => send('PUT', `/quiz/api/putQuiz/${id}`, body),
  remove: (id) => remove(`/quiz/api/deleteQuiz/${id}`),
  saveResult: (body) => send('POST', '/quiz/api/saveResult', body),
}

export const concerns = {
  byCourse: (code) => read(`/concern/api/getConcernsByCourse/${enc(code)}`),
  byStudent: (userid, code) => read(`/concern/api/getConcernsByStudent/${userid}/${enc(code)}`),
  create: (userid, code, body) => send('POST', `/concern/api/postConcern?userid=${userid}&code=${enc(code)}`, body),
  reply: (id, body) => send('PUT', `/concern/api/replyConcern/${id}`, body),
}

export const notifications = {
  byUser: (userid, code) => read(`/notification/api/getNotifications/${userid}/${enc(code)}`),
  markAllSeen: (userid, code) => send('PUT', `/notification/api/markAllSeen/${userid}/${enc(code)}`),
}
export const gradebook = {
  get: (code) => read(`/gradebook/api/getGradebook/${enc(code)}`),
  save: (code, body) => send('PUT', `/gradebook/api/saveGradebook/${enc(code)}`, body),
  forStudent: (userid, code) => read(`/gradebook/api/getStudentGradebook/${userid}/${enc(code)}`),
}
export const quizBank = {
  get: (code) => read(`/quizbank/api/getBank/${enc(code)}`),
  saveQuizzes: (code, quizzes) => send('PUT', `/quizbank/api/saveQuizzes/${enc(code)}`, { quizzes }),
  saveAttempt: (code, attempt) => send('PUT', `/quizbank/api/saveAttempt/${enc(code)}`, attempt),
  deleteAttempt: (code, id) => remove(`/quizbank/api/deleteAttempt/${enc(code)}/${enc(id)}`),
  forStudent: (userid, code) => read(`/quizbank/api/getStudentBank/${userid}/${enc(code)}`),
  saveStudentAttempt: (userid, code, attempt) =>
    send('PUT', `/quizbank/api/saveStudentAttempt/${userid}/${enc(code)}`, attempt),
}

export const admin = {
  registrations: () => read('/admin/api/getRegistrations'),
  approve: (id) => send('PUT', `/admin/api/approveUser/${id}`),
  reject: (id) => send('PUT', `/admin/api/rejectUser/${id}`),
}
