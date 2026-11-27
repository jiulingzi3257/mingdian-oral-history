// 后端接口封装；MVP 阶段同源调用，生产构建由后端静态托管。

async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    const err = new Error(body.error || `请求失败 ${res.status}`)
    err.code = body.code
    err.status = res.status
    throw err
  }
  const type = res.headers.get('Content-Type') || ''
  return type.includes('application/json') ? res.json() : res
}

export const api = {
  health: () => request('/health'),

  createPerson: (payload) => request('/persons', { method: 'POST', body: JSON.stringify(payload) }),
  listPersons: () => request('/persons'),
  getPerson: (id) => request(`/persons/${id}`),
  updatePerson: (id, payload) => request(`/persons/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  createSession: (payload) => request('/sessions', { method: 'POST', body: JSON.stringify(payload) }),
  getSession: (id) => request(`/sessions/${id}`),
  chat: (sessionId, text) => request('/chat', { method: 'POST', body: JSON.stringify({ sessionId, text }) }),

  consentTemplate: () => request('/consent/template'),
  submitConsent: (personId, payload) => request(`/persons/${personId}/consent`, { method: 'POST', body: JSON.stringify(payload) }),

  events: (personId, params = {}) => {
    const q = new URLSearchParams({ personId, ...params }).toString()
    return request(`/events?${q}`)
  },
  timeline: (personId) => request(`/timeline?personId=${personId}`),
  leads: (personId, type) => request(`/leads?personId=${personId}${type ? `&type=${type}` : ''}`),
  updateEvent: (id, patch) => request(`/events/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),

  knowledge: () => request('/knowledge'),
  dialects: () => request('/dialects'),

  preview: (personId) => request(`/export/preview?personId=${personId}`),
  biographyDocxUrl: (personId) => `/api/export/biography.docx?personId=${personId}`,
  archiveCsvUrl: (personId) => `/api/export/archive.csv?personId=${personId}`
}

const PERSON_KEY = 'mingdian.personId'
export const store = {
  getPersonId: () => localStorage.getItem(PERSON_KEY),
  setPersonId: (id) => localStorage.setItem(PERSON_KEY, id),
  clear: () => localStorage.removeItem(PERSON_KEY)
}
