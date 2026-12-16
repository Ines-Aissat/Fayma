import { addDaysISO, labelOf } from './finance'
import { addMonthsClamped, RECURRENCES } from './recurrence'

export const SINGLE_ACCOUNT_ID = 'ACC-0001'

// ---------------------------------------------------------------------------
// Contract with POST /api/forecast (backend/app/schemas/forecast.py)
//  - category: one of BACKEND_CATEGORIES (the backend also accepts a few aliases, we send clean keys)
//  - transactions: sorted by date ASCENDING, amount > 0, at least 28 days of history
//  - planned_events: recurrence in RECURRENCES, end_date only when recurrent and >= date, delay_days >= 0
//  - horizon_days: 7 or 30
//  - initial_balance: the balance AT THE END of the history (the backend adds the forecast net flows to it)
// ---------------------------------------------------------------------------
export const BACKEND_CATEGORIES = ['vente', 'fournisseur', 'loyer', 'salaires', 'charges', 'credit_client', 'impots_taxes', 'autre']
export const HORIZONS = [7, 30]
export const MIN_HISTORY_DAYS = 28

// Old frontend keys + the aliases the backend itself understands -> backend keys.
const CAT_ALIASES = {
  sales: 'vente', ventes: 'vente', supplier: 'fournisseur', fournisseurs: 'fournisseur', rent: 'loyer', salaries: 'salaires',
  utilities: 'charges', transport: 'charges', kridi: 'credit_client', taxes: 'impots_taxes', other: 'autre', autres: 'autre', prelevement: 'autre',
}
export const normalizeCategory = (c) => {
  const k = String(c ?? '').trim().toLowerCase()
  return BACKEND_CATEGORIES.includes(k) ? k : CAT_ALIASES[k] || 'autre'
}

const ISO = /^\d{4}-\d{2}-\d{2}$/
const isISO = (s) => typeof s === 'string' && ISO.test(s) && !Number.isNaN(Date.parse(s))
const daysBetween = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000)

// Number of calendar days covered by the history (first to last transaction, inclusive): what the backend checks.
export const historySpanDays = (txs) => {
  if (!txs.length) return 0
  const dates = txs.map((t) => t.date).sort()
  return daysBetween(dates[0], dates[dates.length - 1]) + 1
}

// Builds a request that satisfies every backend validation, plus the warnings the UI must show.
// `state` is the DataContext state: { account, transactions, events }.
export function buildForecastRequest({ account, transactions = [], events = [] }, horizonDays = 30, lang = 'fr') {
  const warnings = []
  const isPrimaryAccount = (accId) => !accId || accId === SINGLE_ACCOUNT_ID

  // History = transactions of ACC-0001, oldest first (ties keep a stable order).
  let dropped = 0
  const history = []
  transactions.forEach((t, i) => {
    const amount = Number(t.amount)
    if (!isPrimaryAccount(t.accountId) || !isISO(t.date) || !(amount > 0) || !['income', 'expense'].includes(t.type)) {
      if (isPrimaryAccount(t.accountId)) dropped++
      return
    }
    const category = normalizeCategory(t.category)
    history.push({ i, date: t.date, type: t.type, amount, category, label: (labelOf(t.label, lang) || '').trim() || category })
  })
  history.sort((a, b) => a.date.localeCompare(b.date) || b.i - a.i) // store keeps newest first, so reverse index = chronological
  const txs = history.map(({ i: _i, ...t }) => t)

  // Balance at the end of history = what ACC-0001 holds today (initial balance + all transactions).
  const initial = Number(account?.initialBalance) || 0
  const net = txs.reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0)
  const initial_balance = Math.round((initial + net) * 100) / 100
  const min_threshold = Math.max(0, Number(account?.minThreshold) || 0)

  let fixedEvents = 0
  const planned_events = []
  events.forEach((e) => {
    const amount = Number(e.amount)
    if (!isPrimaryAccount(e.accountId) || !isISO(e.date) || !(amount > 0) || !['income', 'expense'].includes(e.type)) return
    const recurrence = RECURRENCES.includes(e.recurrence) ? e.recurrence : 'none'
    let end_date = recurrence !== 'none' && isISO(e.end_date) && e.end_date >= e.date ? e.end_date : null
    if (e.end_date && end_date !== e.end_date) fixedEvents++ // end_date dropped: not recurrent or before the first date
    // The ORIGINAL date is sent; the delay travels in `delay_days` (the backend shifts each occurrence itself).
    const delay_days = e.delayed ? Math.max(0, Math.floor(Number(e.delayDays) || 0)) : 0
    planned_events.push({ date: e.date, type: e.type, amount, category: normalizeCategory(e.category), label: labelOf(e.label, lang) || normalizeCategory(e.category), recurrence, end_date, delay_days })
  })

  const historyDays = historySpanDays(txs)
  if (!txs.length) warnings.push({ code: 'noHistory' })
  else if (historyDays < MIN_HISTORY_DAYS) warnings.push({ code: 'shortHistory', days: historyDays, missing: MIN_HISTORY_DAYS - historyDays })
  if (dropped) warnings.push({ code: 'droppedRows', count: dropped })
  if (fixedEvents) warnings.push({ code: 'fixedEvents', count: fixedEvents })

  return {
    payload: { initial_balance, min_threshold, horizon_days: HORIZONS.includes(horizonDays) ? horizonDays : 30, transactions: txs, planned_events },
    warnings, historyDays,
    ready: txs.length > 0 && historyDays >= MIN_HISTORY_DAYS,
  }
}

// ---------------------------------------------------------------------------
// Unified view-model used by the page, whatever the source (API or local fallback engine).
// daily: { date, income, expense, net, eventsNet, balance, p10?, p90? }
// ---------------------------------------------------------------------------
export function normalizeApiResponse(r) {
  if (!r || !Array.isArray(r.daily_forecasts) || !r.daily_forecasts.length) throw Object.assign(new Error('bad_response'), { code: 'bad_response' })
  // P10–P90 (backend: balance_p10 / balance_p90). The band is shown only if every day carries finite bounds.
  const num = (v) => (v == null || v === '' ? NaN : Number(v))
  const daily = r.daily_forecasts.map((d) => {
    const a = num(d.balance_p10), b = num(d.balance_p90)
    const ok = Number.isFinite(a) && Number.isFinite(b)
    return {
      date: d.date, income: d.predicted_income, expense: d.predicted_expense, net: d.predicted_net, eventsNet: d.planned_events_net, balance: d.predicted_balance,
      ...(ok ? { p10: Math.min(a, b, d.predicted_balance), p90: Math.max(a, b, d.predicted_balance) } : {}),
    }
  })
  return {
    source: 'live', horizon: r.horizon_days, modelUsed: r.model_used, hasBand: daily.every((d) => d.p10 != null),
    initialBalance: r.initial_balance, minThreshold: r.min_threshold, finalBalance: r.final_balance, minimumBalance: r.minimum_balance,
    alertType: r.alert_type, alerts: (r.alerts || []).map((a) => ({ type: a.type || r.alert_type, message: a.message, date: a.date || null })),
    daily,
  }
}

// Occurrences of one planned event inside [start, end] — same rules as backend/app/services/events.py.
function occurrences(ev, start, end) {
  const limit = ev.end_date && ev.end_date < end ? ev.end_date : end
  const dates = []
  if (ev.recurrence === 'none') { if (ev.date >= start && ev.date <= limit) dates.push(ev.date) }
  else {
    const step = { monthly: 1, quarterly: 3, yearly: 12 }[ev.recurrence]
    for (let i = 0; i < 5000; i++) {
      const d = ev.recurrence === 'weekly' ? addDaysISO(ev.date, 7 * i) : addMonthsClamped(ev.date, step * i)
      if (d > limit) break
      if (d >= start) dates.push(d)
    }
  }
  return dates.map((d) => addDaysISO(d, ev.delay_days || 0)).filter((d) => d >= start && d <= end)
}

const weekday = (iso) => new Date(iso + 'T00:00:00Z').getUTCDay()
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0)

// Local fallback engine (used when the API is unreachable). Same request in, same view-model out.
// Method: average of the same weekday over the last weeks of history (recurring categories are left to planned events,
// like the backend), + planned events with their delay, + an 80 % band (P10–P90) from the dispersion of daily net flows.
export function localForecast(payload) {
  const { transactions: txs, planned_events: evs, horizon_days: h, initial_balance, min_threshold } = payload
  const first = txs[0].date, last = txs[txs.length - 1].date
  const excluded = new Set(evs.filter((e) => e.recurrence !== 'none').map((e) => `${e.category}|${e.type}`))
  const span = daysBetween(first, last) + 1
  const inc = Array(span).fill(0), exp = Array(span).fill(0)
  txs.forEach((t) => { if (excluded.has(`${t.category}|${t.type}`)) return; (t.type === 'income' ? inc : exp)[daysBetween(first, t.date)] += t.amount })
  const days = Array.from({ length: span }, (_, i) => addDaysISO(first, i))
  const recent = days.map((d, i) => ({ wd: weekday(d), inc: inc[i], exp: exp[i] })).slice(-Math.min(span, 56)) // last 8 weeks at most
  const avg = (wd, k) => { const s = recent.filter((r) => r.wd === wd).map((r) => r[k]); return s.length ? mean(s) : mean(recent.map((r) => r[k])) }
  const nets = recent.map((r) => r.inc - r.exp)
  const sd = Math.sqrt(mean(nets.map((x) => (x - mean(nets)) ** 2)))

  const start = addDaysISO(last, 1), end = addDaysISO(last, h)
  const byDate = {}
  evs.forEach((e) => occurrences(e, start, end).forEach((d) => { byDate[d] = (byDate[d] || 0) + (e.type === 'income' ? e.amount : -e.amount) }))

  let balance = initial_balance
  const daily = []
  for (let k = 1; k <= h; k++) {
    const date = addDaysISO(last, k), wd = weekday(date)
    const eventsNet = byDate[date] || 0
    const income = avg(wd, 'inc') + Math.max(eventsNet, 0), expense = avg(wd, 'exp') + Math.max(-eventsNet, 0)
    const net = income - expense
    balance += net
    const spread = 1.28 * sd * Math.sqrt(k)
    daily.push({ date, income, expense, net, eventsNet, balance, p10: balance - spread, p90: balance + spread })
  }
  return finalize({ source: 'local', horizon: h, modelUsed: null, hasBand: true, initialBalance: initial_balance, minThreshold: min_threshold, daily })
}

// Same alert rules as backend/app/services/alerts.py.
function finalize(r) {
  const balances = r.daily.map((d) => d.balance)
  const below = r.daily.find((d) => d.balance < r.minThreshold)
  let alertType = 'none', alerts = []
  if (r.initialBalance < r.minThreshold) { alertType = 'immediate'; alerts = [{ type: 'immediate', message: null, date: null }] }
  else if (below) { alertType = 'predictive'; alerts = [{ type: 'predictive', message: null, date: below.date }] }
  return { ...r, alertType, alerts, minimumBalance: Math.min(...balances), finalBalance: balances[balances.length - 1] }
}

// ---------------------------------------------------------------------------
// Chart rows (shape expected by ForecastChart): a few days of reconstructed history, an anchor row "today"
// holding both `actual` and `forecast`, then one row per forecast day (with p10/p90/band when available).
// ---------------------------------------------------------------------------
export function toChartRows(result, payload, historyDays = 14) {
  const txs = payload.transactions
  const anchor = txs[txs.length - 1].date
  const netAfter = (d) => txs.filter((t) => t.date > d).reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0)
  const rows = []
  for (let i = historyDays; i >= 1; i--) { const date = addDaysISO(anchor, -i); rows.push({ date, actual: Math.round(payload.initial_balance - netAfter(date)) }) }
  rows.push({ date: anchor, actual: payload.initial_balance, forecast: payload.initial_balance, p10: payload.initial_balance, p90: payload.initial_balance, band: [payload.initial_balance, payload.initial_balance] })
  result.daily.forEach((d) => rows.push({ date: d.date, forecast: Math.round(d.balance), ...(d.p10 != null ? { p10: Math.round(d.p10), p90: Math.round(d.p90), band: [Math.round(d.p10), Math.round(d.p90)] } : {}) }))
  return rows
}

// Readable text for an axios error (network / timeout / FastAPI 400 + 422 details).
export function describeError(err) {
  const res = err?.response
  if (!res) return { kind: err?.code === 'bad_response' ? 'invalid' : 'unreachable', detail: err?.code === 'bad_response' ? '' : err?.message || '' }
  const d = res.data?.detail
  const detail = Array.isArray(d) ? d.map((x) => `${(x.loc || []).slice(1).join('.')}: ${x.msg}`).join(' · ') : typeof d === 'string' ? d : ''
  return { kind: res.status >= 500 ? 'server' : 'invalid', status: res.status, detail }
}