import { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import { accountBalance, applyDelay, resetDelay, todayISO } from '../utils/finance'
import { buildForecastRequest } from '../utils/forecast'

export const SINGLE_ACCOUNT_ID = 'ACC-0001'
export const dataKeyFor = (email) => `fayma-data-v2:${email}`

const empty = { account: null, transactions: [], events: [], nextTx: 1, nextEv: 1 }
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
    accountId: SINGLE_ACCOUNT_ID,
  })),
  events: (s.events || []).map((e) => ({
    recurrence: 'none',
    end_date: null,
    ...fixCat(e),
    accountId: SINGLE_ACCOUNT_ID,
  })),
})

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
        transactions: s.transactions.map((t) => (t.id === a.tx.id ? { ...a.tx, accountId: SINGLE_ACCOUNT_ID } : t)),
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
        events: s.events.map((e) => (e.id === a.ev.id ? { ...e, ...a.ev, accountId: SINGLE_ACCOUNT_ID } : e)),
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
  useEffect(() => {
    try {
      if (storageKey) localStorage.setItem(storageKey, JSON.stringify(s))
    } catch {
      /* storage full or blocked */
    }
  }, [s, storageKey])

  const value = useMemo(() => {
    const balance = accountBalance(s.account, s.transactions)
    return {
      ...s,
      accountId: SINGLE_ACCOUNT_ID,
      balance,
      total: balance,
      // Body of POST /api/forecast + warnings (history < 28 days, dropped rows...). Recomputed whenever data or delays change.
      forecastRequest: (horizonDays = 30) => buildForecastRequest(s, horizonDays),
      clearData: () => d({ type: 'CLEAR' }),
      addTransaction: (tx) => d({ type: 'ADD_TX', tx }),
      updateTransaction: (tx) => d({ type: 'UPD_TX', tx }),
      deleteTransaction: (id) => d({ type: 'DEL_TX', id }),
      importTransactions: (txs) => d({ type: 'ADD_TXS', txs }),
      setAccount: (acc) => d({ type: 'SET_ACC', acc }),
      addAccount: (acc) => d({ type: 'ADD_ACC', acc }),
      updateAccount: (acc) => d({ type: 'UPD_ACC', acc }),
      deleteAccount: (id) => d({ type: 'DEL_ACC', id }),
      addEvent: (ev) => d({ type: 'ADD_EV', ev }),
      updateEvent: (ev) => d({ type: 'UPD_EV', ev }),
      deleteEvent: (id) => d({ type: 'DEL_EV', id }),
      simulateDelay: (id, days) => d({ type: 'DELAY', id, days }),
      clearDelay: (id) => d({ type: 'UNDELAY', id }),
    }
  }, [s])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}