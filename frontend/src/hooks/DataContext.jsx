import { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import { buildDemoStore } from '../data/demoData'
import { accountBalance, consolidatedBalance, applyDelay, resetDelay, todayISO } from '../utils/finance'
import { buildForecastRequest } from '../utils/forecast'

// Single source of truth for accounts, transactions and future events (persisted in localStorage).
export const dataKeyFor = (email) => `fayma-data-v2:${email}`
const empty = { demoLoaded: false, accounts: [], transactions: [], events: [], nextTx: 1, nextEv: 1, nextAcc: 1 }
const pad = (p, n) => `${p}-${String(n).padStart(4, '0')}`
// Old category keys (before the backend contract) -> backend keys.
const CAT_MAP = { sales: 'vente', supplier: 'fournisseur', rent: 'loyer', salaries: 'salaires', utilities: 'charges', kridi: 'credit_client', taxes: 'impots_taxes', other: 'autre' }
const fixCat = (x) => ({ ...x, category: CAT_MAP[x.category] || x.category })
const migrate = (s) => ({ ...s, transactions: s.transactions.map(fixCat), events: s.events.map((e) => ({ recurrence: 'none', end_date: null, ...fixCat(e) })) })

// Reads this user's saved data; a brand-new demo user starts with the synthetic scenario.
const makeInit = (key, seedDemo) => () => {
  if (!key) return empty
  try { const raw = localStorage.getItem(key); if (raw) return migrate({ ...empty, ...JSON.parse(raw) }) } catch { /* ignore corrupt data */ }
  return seedDemo ? buildDemoStore() : empty
}

function reducer(s, a) {
  switch (a.type) {
    case 'LOAD_DEMO': return a.state
    case 'CLEAR': return empty
    case 'ADD_TX': return { ...s, transactions: [{ ...a.tx, id: pad('TX', s.nextTx) }, ...s.transactions], nextTx: s.nextTx + 1 }
    case 'ADD_TXS': { let n = s.nextTx; const list = a.txs.map((t) => ({ ...t, accountId: a.accountId, id: pad('TX', n++) })); return { ...s, transactions: [...list, ...s.transactions], nextTx: n } }
    case 'UPD_TX': return { ...s, transactions: s.transactions.map((t) => (t.id === a.tx.id ? a.tx : t)) }
    case 'DEL_TX': return { ...s, transactions: s.transactions.filter((t) => t.id !== a.id) }
    case 'ADD_ACC': return { ...s, accounts: [...s.accounts, { ...a.acc, id: pad('ACC', s.nextAcc), createdAt: a.acc.createdAt || todayISO() }], nextAcc: s.nextAcc + 1 }
    case 'UPD_ACC': return { ...s, accounts: s.accounts.map((x) => (x.id === a.acc.id ? { ...x, ...a.acc } : x)) }
    case 'DEL_ACC': { // history is never deleted: used accounts are archived instead
      const used = s.transactions.some((t) => t.accountId === a.id) || s.events.some((e) => e.accountId === a.id)
      return { ...s, accounts: used ? s.accounts.map((x) => (x.id === a.id ? { ...x, archived: true } : x)) : s.accounts.filter((x) => x.id !== a.id) }
    }
    case 'ADD_EV': return { ...s, events: [{ delayed: Boolean(a.ev.delayed), simulatedDate: a.ev.simulatedDate || null, delayDays: Number(a.ev.delayDays) || 0, ...a.ev, id: pad('EV', s.nextEv) }, ...s.events], nextEv: s.nextEv + 1 }
    case 'UPD_EV': return { ...s, events: s.events.map((e) => (e.id === a.ev.id ? { ...e, ...a.ev } : e)) }
    case 'DEL_EV': return { ...s, events: s.events.filter((e) => e.id !== a.id) }
    case 'DELAY': return { ...s, events: s.events.map((e) => (e.id === a.id ? applyDelay(e, a.days) : e)) }
    case 'UNDELAY': return { ...s, events: s.events.map((e) => (e.id === a.id ? resetDelay(e) : e)) }
    default: return s
  }
}

const Ctx = createContext(null)
export const useData = () => useContext(Ctx)

export function DataProvider({ children, storageKey, seedDemo }) {
  const [s, d] = useReducer(reducer, undefined, makeInit(storageKey, seedDemo))
  useEffect(() => { try { if (storageKey) localStorage.setItem(storageKey, JSON.stringify(s)) } catch { /* storage full or blocked */ } }, [s])
  const value = useMemo(() => ({
    ...s,
    activeAccounts: s.accounts.filter((a) => !a.archived),
    balanceOf: (acc) => accountBalance(acc, s.transactions),
    total: consolidatedBalance(s.accounts, s.transactions),
    accountName: (id) => { const a = s.accounts.find((x) => x.id === id); return a ? a.name + (a.archived ? ' ⌀' : '') : '—' },
    // Body of POST /api/forecast + warnings (history < 28 days, dropped rows...). Recomputed whenever data or delays change.
    forecastRequest: (horizonDays = 30) => buildForecastRequest(s, horizonDays),
    loadDemoData: () => d({ type: 'LOAD_DEMO', state: buildDemoStore() }),
    clearData: () => d({ type: 'CLEAR' }),
    addTransaction: (tx) => d({ type: 'ADD_TX', tx }),
    updateTransaction: (tx) => d({ type: 'UPD_TX', tx }),
    deleteTransaction: (id) => d({ type: 'DEL_TX', id }),
    importTransactions: (txs, accountId) => d({ type: 'ADD_TXS', txs, accountId }),
    addAccount: (acc) => d({ type: 'ADD_ACC', acc }),
    updateAccount: (acc) => d({ type: 'UPD_ACC', acc }),
    deleteAccount: (id) => d({ type: 'DEL_ACC', id }),
    addEvent: (ev) => d({ type: 'ADD_EV', ev }),
    updateEvent: (ev) => d({ type: 'UPD_EV', ev }),
    deleteEvent: (id) => d({ type: 'DEL_EV', id }),
    simulateDelay: (id, days) => d({ type: 'DELAY', id, days }),
    clearDelay: (id) => d({ type: 'UNDELAY', id }),
  }), [s])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}