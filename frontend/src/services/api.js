import axios from 'axios'
import { buildDemoScenario } from '../data/demoData'

const client = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000', timeout: 15000 })

// POST /api/forecast
// Request : { initial_balance, min_threshold, horizon_days (7|30), transactions[], planned_events[] }  (see utils/forecast.js)
// Response: { horizon_days, model_used, initial_balance, min_threshold, final_balance, minimum_balance,
//             alert_type: 'none'|'predictive'|'immediate', alerts: [{ type, message, date }], daily_forecasts[] }
// `signal` (optional AbortSignal) lets the caller cancel a request that became obsolete.
export const getForecast = (payload, { signal } = {}) => client.post('/api/forecast', payload, { signal }).then((r) => r.data)

// Phase 1: no backend needed, returns the synthetic scenario.
export const loadDemoScenario = () => new Promise((res) => setTimeout(() => res(buildDemoScenario()), 700))

// ---------------------------------------------------------------------------
// Authentication (MOCK). Accounts live in this browser's localStorage only.
// The backend developer can replace each function body with a real request,
// e.g. `client.post('<login endpoint>', { email, password }).then((r) => r.data)`.
// Keep the same inputs/outputs: every function resolves with { name, email }
// and rejects with an Error whose `.code` is 'invalid_credentials' or 'email_exists'.
// ---------------------------------------------------------------------------
export const DEMO_EMAIL = 'demo@fayma.local'
const USERS_KEY = 'fayma-users'
const wait = (ms = 500) => new Promise((r) => setTimeout(r, ms))
const fail = (code) => Object.assign(new Error(code), { code })
const readUsers = () => { try { return JSON.parse(localStorage.getItem(USERS_KEY)) || [] } catch { return [] } }
// Mock only: a real backend must hash passwords server-side.
const hash = async (s) => {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('') }
  catch { return 'plain:' + s }
}

export async function registerUser({ name, email, password }) {
  await wait()
  const e = email.trim().toLowerCase(), users = readUsers()
  if (e === DEMO_EMAIL || users.some((u) => u.email === e)) throw fail('email_exists')
  users.push({ name: name.trim(), email: e, passwordHash: await hash(password) })
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
  return { name: name.trim(), email: e }
}

export async function loginUser({ email, password }) {
  await wait()
  const e = email.trim().toLowerCase(), u = readUsers().find((x) => x.email === e)
  if (!u || u.passwordHash !== (await hash(password))) throw fail('invalid_credentials')
  return { name: u.name, email: u.email }
}

// Placeholder: this is where a real session / token would be invalidated.
export async function logoutUser() { await wait(100) }

// Demo mode: no credentials, a fixed local profile (its data is seeded with the synthetic scenario).
export const loginDemo = async () => ({ name: 'Commerçant démo', email: DEMO_EMAIL })
