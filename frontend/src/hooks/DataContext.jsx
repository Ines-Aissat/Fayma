import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { accountBalance, addDaysISO, applyDelay, labelOf, resetDelay, todayISO } from '../utils/finance'
import { buildForecastRequest, normalizeCategory } from '../utils/forecast'
import { fetchData, getToken, syncData, syncKeepalive } from '../services/api'

export const SINGLE_ACCOUNT_ID = 'ACC-0001'
export const dataKeyFor = (email) => `fayma-data-v2:${email}`

const empty = { account: null, transactions: [], events: [], nextTx: 1, nextEv: 1 }
export const newUid = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16) }))
const pad = (p, n) => `${p}-${String(n).padStart(4, '0')}`
// Old category keys (before the backend contract) -> backend keys.
const CAT_MAP = { sales: 'vente', supplier: 'fournisseur', rent: 'loyer', salaries: 'salaires', utilities: 'charges', kridi: 'credit_client', taxes: 'impots_taxes', other: 'autre' }
const fixCat = (x) => ({ ...x, category: CAT_MAP[x.category] || x.category })

const normalizeAccount = (acc) => {
  if (!acc) return null
  return {
    ...acc,
    id: SINGLE_ACCOUNT_ID,
    minThreshold: Number(acc.minThreshold) || 0,
    initialBalance: Number(acc.initialBalance) || 0,
    createdAt: acc.createdAt || todayISO(),
  }
}

const normalizeState = (s) => ({
  ...empty,
  ...s,
  account: normalizeAccount(s.account),
  transactions: (s.transactions || []).map((t) => ({
    ...fixCat(t),
    uid: t.uid || newUid(),
    accountId: SINGLE_ACCOUNT_ID,
  })),
  events: (s.events || []).map((e) => ({
    recurrence: 'none',
    end_date: null,
    ...fixCat(e),
    uid: e.uid || newUid(),
    accountId: SINGLE_ACCOUNT_ID,
  })),
})


// ---- Supabase sync (through the backend: GET /api/data, POST /api/data/sync) ------------------------
// Every transaction / event carries a `uid` (uuid) = its row id in Supabase. The frontend keeps a snapshot of what the
// server is known to hold and, after each change, sends only the difference (upserts + deletes). Retrying is harmless.
const ISO = /^\d{4}-\d{2}-\d{2}$/
const OK_TYPE = ['income', 'expense']
const NUM = ['amount', 'initial_balance', 'min_threshold', 'horizon_days', 'delay_days']
const ACC_KEYS = ['initial_balance', 'min_threshold', 'horizon_days']
const TX_KEYS = ['date', 'type', 'amount', 'category', 'label', 'notes']
const EV_KEYS = [...TX_KEYS, 'recurrence', 'end_date', 'delay_days']
const canon = (o, keys) => JSON.stringify(keys.map((k) => { const v = o[k]; return v === '' || v == null ? null : NUM.includes(k) ? Number(v) : v }))

export const toServer = (s) => ({
  account: s.account ? { initial_balance: Number(s.account.initialBalance) || 0, min_threshold: Math.max(0, Number(s.account.minThreshold) || 0), horizon_days: 30 } : null,
  transactions: s.transactions
    .filter((t) => t.uid && ISO.test(t.date) && Number(t.amount) > 0 && OK_TYPE.includes(t.type))
    .map((t) => ({ id: t.uid, date: t.date, type: t.type, amount: Number(t.amount), category: normalizeCategory(t.category), label: labelOf(t.label, 'fr') || '', notes: t.notes || null })),
  planned_events: s.events
    .filter((e) => e.uid && ISO.test(e.date) && Number(e.amount) > 0 && OK_TYPE.includes(e.type))
    .map((e) => ({
      id: e.uid, date: e.date, type: e.type, amount: Number(e.amount), category: normalizeCategory(e.category), label: labelOf(e.label, 'fr') || '', notes: e.notes || null,
      recurrence: e.recurrence || 'none', end_date: e.end_date && ISO.test(e.end_date) ? e.end_date : null, delay_days: e.delayed ? Math.max(0, Math.floor(Number(e.delayDays) || 0)) : 0,
    })),
})

// What the server holds, as canonical strings: { account, tx: {id: str}, ev: {id: str} }.
export const makeSnap = (p) => ({
  account: p.account ? canon(p.account, ACC_KEYS) : null,
  tx: Object.fromEntries((p.transactions || []).map((r) => [r.id, canon(r, TX_KEYS)])),
  ev: Object.fromEntries((p.planned_events || []).map((r) => [r.id, canon(r, EV_KEYS)])),
})

const CHUNK = 500
// Difference between the local payload and the snapshot -> list of request bodies ([] = nothing to send).
export const diffBodies = (p, snap) => {
  const bodies = []
  const acc = p.account && canon(p.account, ACC_KEYS) !== snap.account ? p.account : null
  const part = (rows, keys, known) => {
    const ids = new Set(rows.map((r) => r.id))
    return { upsert: rows.filter((r) => known[r.id] !== canon(r, keys)), del: Object.keys(known).filter((id) => !ids.has(id)) }
  }
  const tx = part(p.transactions, TX_KEYS, snap.tx)
  const ev = part(p.planned_events, EV_KEYS, snap.ev)
  if (acc) bodies.push({ account: acc })
  for (let i = 0; i < tx.del.length; i += CHUNK) bodies.push({ transactions: { delete: tx.del.slice(i, i + CHUNK) } })
  for (let i = 0; i < ev.del.length; i += CHUNK) bodies.push({ planned_events: { delete: ev.del.slice(i, i + CHUNK) } })
  for (let i = 0; i < tx.upsert.length; i += CHUNK) bodies.push({ transactions: { upsert: tx.upsert.slice(i, i + CHUNK) } })
  for (let i = 0; i < ev.upsert.length; i += CHUNK) bodies.push({ planned_events: { upsert: ev.upsert.slice(i, i + CHUNK) } })
  return bodies
}
export const applyToSnap = (snap, b) => {
  if (b.account) snap.account = canon(b.account, ACC_KEYS)
  b.transactions?.upsert?.forEach((r) => { snap.tx[r.id] = canon(r, TX_KEYS) })
  b.transactions?.delete?.forEach((id) => { delete snap.tx[id] })
  b.planned_events?.upsert?.forEach((r) => { snap.ev[r.id] = canon(r, EV_KEYS) })
  b.planned_events?.delete?.forEach((id) => { delete snap.ev[id] })
}

export const fromServer = (d, local) => ({
  ...local,
  account: normalizeAccount({ ...(local.account || {}), initialBalance: d.account?.initial_balance ?? local.account?.initialBalance ?? 0, minThreshold: d.account?.min_threshold ?? local.account?.minThreshold ?? 0 }),
  transactions: d.transactions.map((t, i) => ({ ...t, uid: t.id, notes: t.notes || '', id: pad('TX', d.transactions.length - i), accountId: SINGLE_ACCOUNT_ID })),
  events: d.planned_events.map((e, i) => {
    const days = Number(e.delay_days) || 0
    return { ...e, uid: e.id, notes: e.notes || '', delayed: days > 0, delayDays: days, simulatedDate: days > 0 ? addDaysISO(e.date, days) : null, id: pad('EV', d.planned_events.length - i), accountId: SINGLE_ACCOUNT_ID }
  }),
  nextTx: d.transactions.length + 1,
  nextEv: d.planned_events.length + 1,
})

// "Unsynced changes" marker, kept per user in localStorage: if the page is closed or the network fails before the server
// confirmed a change, the next load keeps the local data and pushes it instead of overwriting it with older server data.
const dirtyKey = (k) => `${k}:unsynced`
const isDirty = (k) => { try { return localStorage.getItem(dirtyKey(k)) === '1' } catch { return false } }
const setDirty = (k, v) => { try { v ? localStorage.setItem(dirtyKey(k), '1') : localStorage.removeItem(dirtyKey(k)) } catch { /* storage blocked */ } }

// Lets the logout button wait for pending changes to reach the server.
let flusher = null
export const flushPendingData = async () => (flusher ? flusher() : true)

const makeInit = (key) => () => {
  if (!key) return empty
  try {
    const raw = localStorage.getItem(key)
    if (raw) return normalizeState({ ...empty, ...JSON.parse(raw) })
  } catch {
    /* ignore corrupt data */
  }
  return empty
}

function reducer(s, a) {
  switch (a.type) {
    case 'LOAD':
      return normalizeState(a.state)
    case 'CLEAR':
      return empty
    case 'ADD_TX':
      return {
        ...s,
        transactions: [{ ...a.tx, accountId: SINGLE_ACCOUNT_ID, id: pad('TX', s.nextTx) }, ...s.transactions],
        nextTx: s.nextTx + 1,
      }
    case 'ADD_TXS': {
      let n = s.nextTx
      const list = a.txs.map((t) => ({ ...t, accountId: SINGLE_ACCOUNT_ID, id: pad('TX', n++) }))
      return { ...s, transactions: [...list, ...s.transactions], nextTx: n }
    }
    case 'UPD_TX':
      return {
        ...s,
        transactions: s.transactions.map((t) => (t.id === a.tx.id ? { ...a.tx, uid: t.uid, accountId: SINGLE_ACCOUNT_ID } : t)),
      }
    case 'DEL_TX':
      return { ...s, transactions: s.transactions.filter((t) => t.id !== a.id) }
    case 'SET_ACC':
    case 'ADD_ACC':
    case 'UPD_ACC':
      return {
        ...s,
        account: normalizeAccount({ ...(s.account || {}), ...a.acc, id: SINGLE_ACCOUNT_ID }),
      }
    case 'DEL_ACC': {
      const used = s.transactions.length > 0 || s.events.length > 0
      return {
        ...s,
        account: used && s.account ? { ...s.account, archived: true } : null,
      }
    }
    case 'ADD_EV':
      return {
        ...s,
        events: [
          {
            delayed: Boolean(a.ev.delayed),
            simulatedDate: a.ev.simulatedDate || null,
            delayDays: Number(a.ev.delayDays) || 0,
            ...a.ev,
            accountId: SINGLE_ACCOUNT_ID,
            id: pad('EV', s.nextEv),
          },
          ...s.events,
        ],
        nextEv: s.nextEv + 1,
      }
    case 'UPD_EV':
      return {
        ...s,
        events: s.events.map((e) => (e.id === a.ev.id ? { ...e, ...a.ev, uid: e.uid, accountId: SINGLE_ACCOUNT_ID } : e)),
      }
    case 'DEL_EV':
      return { ...s, events: s.events.filter((e) => e.id !== a.id) }
    case 'DELAY':
      return { ...s, events: s.events.map((e) => (e.id === a.id ? applyDelay(e, a.days) : e)) }
    case 'UNDELAY':
      return { ...s, events: s.events.map((e) => (e.id === a.id ? resetDelay(e) : e)) }
    default:
      return s
  }
}

const Ctx = createContext(null)
export const useData = () => useContext(Ctx)

export function DataProvider({ children, storageKey }) {
  const [s, d] = useReducer(reducer, undefined, makeInit(storageKey))
  // Serializing tens of thousands of transactions is expensive. Debounce the
  // local cache write so rapid edits/imports do not block the UI repeatedly.
  useEffect(() => {
    if (!storageKey) return
    const timerId = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(s))
      } catch {
        /* storage full or blocked */
      }
    }, 500)
    return () => clearTimeout(timerId)
  }, [s, storageKey])

  // ---- Supabase sync ------------------------------------------------------------------------------
  const remote = Boolean(storageKey && getToken())
  const [loadState, setLoadState] = useState(remote ? 'loading' : 'off') // loading | ready | error | off
  const [saveState, setSaveState] = useState('saved') // saved | pending | saving | error
  const [attempt, setAttempt] = useState(0)
  const latest = useRef(s)
  latest.current = s
  const snap = useRef(null)
  const queue = useRef(Promise.resolve(true))
  const timer = useRef(null)
  const retry = useRef(null)

  // Sends every pending difference. Serialised, so two syncs never overlap.
  const doSync = async () => {
    for (;;) {
      const bodies = diffBodies(toServer(latest.current), snap.current)
      if (!bodies.length) { setDirty(storageKey, false); setSaveState('saved'); return true }
      setSaveState('saving')
      try {
        for (const b of bodies) { await syncData(b); applyToSnap(snap.current, b) }
      } catch {
        setSaveState('error')
        clearTimeout(retry.current)
        retry.current = setTimeout(() => flush(), 8000) // automatic retry
        return false
      }
    }
  }
  const flush = () => {
    clearTimeout(timer.current)
    clearTimeout(retry.current)
    queue.current = queue.current.then(doSync)
    return queue.current
  }

  // 1) Load the user's data from the server. The app is not shown until this is done (see SyncScreen).
  useEffect(() => {
    if (!remote) return
    let alive = true
    setLoadState('loading')
    fetchData()
      .then((data) => {
        if (!alive) return
        snap.current = makeSnap(data)
        const serverEmpty = !data.account && !data.transactions.length && !data.planned_events.length
        // Server data wins, unless this browser holds changes the server never confirmed (or the server is still empty).
        if (!serverEmpty && !isDirty(storageKey)) d({ type: 'LOAD', state: fromServer(data, latest.current) })
        setLoadState('ready')
      })
      .catch(() => alive && setLoadState('error'))
    return () => { alive = false }
  }, [remote, attempt, storageKey])

  // 2) After each change, push the difference (short debounce). Nothing is sent before the load succeeded,
  //    so an empty screen can never wipe the database.
  useEffect(() => {
    if (loadState !== 'ready') return
    if (!diffBodies(toServer(s), snap.current).length) return
    setDirty(storageKey, true)
    setSaveState((v) => (v === 'saving' ? v : 'pending'))
    timer.current = setTimeout(flush, 700)
    return () => clearTimeout(timer.current)
  }, [s, loadState])

  // 3) Make sure nothing is lost on logout (flushPendingData) or when the tab is closed / reloaded.
  useEffect(() => {
    if (loadState !== 'ready') return
    flusher = flush
    const onHide = () => diffBodies(toServer(latest.current), snap.current).forEach(syncKeepalive)
    window.addEventListener('pagehide', onHide)
    return () => {
      window.removeEventListener('pagehide', onHide)
      if (flusher === flush) flusher = null
    }
  }, [loadState])
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(retry.current) }, [])

  const value = useMemo(() => {
    const balance = accountBalance(s.account, s.transactions)
    return {
      ...s,
      accountId: SINGLE_ACCOUNT_ID,
      syncStatus: { load: loadState, save: saveState, reload: () => setAttempt((n) => n + 1), retrySave: flush },
      balance,
      total: balance,
      // Body of POST /api/forecast + warnings (history < 28 days, dropped rows...). Recomputed whenever data or delays change.
      forecastRequest: (horizonDays = 30) => buildForecastRequest(s, horizonDays),
      clearData: () => d({ type: 'CLEAR' }),
      addTransaction: (tx) => d({ type: 'ADD_TX', tx: { ...tx, uid: newUid() } }),
      updateTransaction: (tx) => d({ type: 'UPD_TX', tx }),
      deleteTransaction: (id) => d({ type: 'DEL_TX', id }),
      importTransactions: (txs) => d({ type: 'ADD_TXS', txs: txs.map((t) => ({ ...t, uid: newUid() })) }),
      setAccount: (acc) => d({ type: 'SET_ACC', acc }),
      addAccount: (acc) => d({ type: 'ADD_ACC', acc }),
      updateAccount: (acc) => d({ type: 'UPD_ACC', acc }),
      deleteAccount: (id) => d({ type: 'DEL_ACC', id }),
      addEvent: (ev) => d({ type: 'ADD_EV', ev: { ...ev, uid: newUid() } }),
      updateEvent: (ev) => d({ type: 'UPD_EV', ev }),
      deleteEvent: (id) => d({ type: 'DEL_EV', id }),
      simulateDelay: (id, days) => d({ type: 'DELAY', id, days }),
      clearDelay: (id) => d({ type: 'UNDELAY', id }),
    }
  }, [s, loadState, saveState])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}