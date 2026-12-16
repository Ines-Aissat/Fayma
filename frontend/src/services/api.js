import axios from 'axios'

const client = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000', timeout: 30000 })

// Supabase access token, issued by POST /api/auth/login|register and kept in localStorage.
const TOKEN_KEY = 'fayma-token'
export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } }
export const setToken = (t) => { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY) } catch { /* blocked storage */ } }
client.interceptors.request.use((cfg) => { const t = getToken(); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg })
// Expired / invalid session: drop it and go back to the login page.
client.interceptors.response.use((r) => r, (err) => {
  if (err?.response?.status === 401 && !String(err.config?.url || '').includes('/auth/')) {
    setToken(null); localStorage.removeItem('fayma-user'); if (location.pathname !== '/login') location.assign('/login')
  }
  return Promise.reject(err)
})

// POST /api/forecast
// Request : { initial_balance, min_threshold, horizon_days (7|30), transactions[], planned_events[] }  (see utils/forecast.js)
// Response: { horizon_days, model_used, initial_balance, min_threshold, final_balance, minimum_balance,
//             alert_type: 'none'|'predictive'|'immediate', alerts: [{ type, message, date }], daily_forecasts[] }
// `signal` (optional AbortSignal) lets the caller cancel a request that became obsolete.
export const getForecast = (payload, { signal } = {}) => client.post('/api/forecast', payload, { signal }).then((r) => r.data)

// Authentication: real accounts (Supabase Auth) proxied by the backend.
// Every function resolves with { name, email } and rejects with an Error whose `.code` is
// 'invalid_credentials' | 'email_exists' | 'network' | 'server'.
const toErr = (err) => {
  const d = err?.response?.data?.detail, st = err?.response?.status
  const code = !err?.response ? 'network' : st === 401 ? 'invalid_credentials' : st === 409 || /^email_exists/.test(d) ? 'email_exists' : 'server'
  return Object.assign(new Error(code), { code })
}
const open = async (path, body) => {
  try {
    const { access_token, name, email } = (await client.post(path, body)).data
    setToken(access_token)
    return { name, email }
  } catch (e) { throw toErr(e) }
}

export const registerUser = ({ name, email, password }) => open('/api/auth/register', { name, email, password })
export const loginUser = ({ email, password }) => open('/api/auth/login', { email, password })
export async function logoutUser() { setToken(null) }

// POST /api/chatbot  { question, context? }  ->  { assistant, answer, analysis }
// `context` is the same body as POST /api/forecast (current local data); optional.
export const askChatbot = (question, context) => client.post('/api/chatbot', { question, context }).then((r) => r.data)

// Data sync with Supabase (through the backend).
// GET  /api/data       -> { account, transactions[], planned_events[] } of the authenticated user (rows carry their `id`).
// POST /api/data/sync  -> applies { account?, transactions:{upsert,delete}, planned_events:{upsert,delete} }; idempotent.
export const fetchData = () => client.get('/api/data').then((r) => r.data)
export const syncData = (body) => client.post('/api/data/sync', body).then((r) => r.data)
// Same call for page close / reload: `keepalive` lets the request finish after the page is gone.
export const syncKeepalive = (body) => {
  const t = getToken()
  if (!t) return
  try {
    fetch(`${client.defaults.baseURL}/api/data/sync`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` }, body: JSON.stringify(body) }).catch(() => {})
  } catch { /* body too large for keepalive: it stays marked as unsynced and is sent at next login */ }
}
