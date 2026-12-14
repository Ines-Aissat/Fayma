// Pure helper functions shared by all pages (easy to test, no React).
export const todayISO = () => new Date().toISOString().slice(0, 10)
export const addDaysISO = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
export const labelOf = (l, lang = 'fr') => (typeof l === 'string' ? l : l?.[lang] ?? l?.fr ?? '')
export const signed = (t) => (t.type === 'income' ? t.amount : -t.amount)

// Balance is ALWAYS computed: initial balance + income - expenses of that account.
export const accountBalance = (acc, txs) => acc.initialBalance + txs.filter((t) => t.accountId === acc.id).reduce((s, t) => s + signed(t), 0)
export const consolidatedBalance = (accs, txs) => accs.filter((a) => !a.archived).reduce((s, a) => s + accountBalance(a, txs), 0)

// Future events: the effective date is the simulated one when a delay is applied.
export const effectiveDate = (e) => (e.delayed && e.simulatedDate) || e.date
export const applyDelay = (e, days) => ({ ...e, delayed: true, delayDays: days, simulatedDate: addDaysISO(e.date, days) })
export const resetDelay = (e) => ({ ...e, delayed: false, delayDays: 0, simulatedDate: null })

// Builds the body of the future POST /api/forecast request (Phase 3 will send it).
export function toForecastPayload({ accounts, transactions, events }, horizonDays = 30) {
  const active = accounts.filter((a) => !a.archived)
  return {
    initial_balance: active.reduce((s, a) => s + a.initialBalance, 0), // balance before the listed transactions
    min_threshold: active.reduce((s, a) => s + (a.minThreshold || 0), 0),
    horizon_days: horizonDays,
    transactions: transactions.map((t) => ({ date: t.date, type: t.type, amount: t.amount, label: labelOf(t.label) })),
    planned_events: events.map((e) => ({ date: effectiveDate(e), type: e.type, amount: e.amount, label: labelOf(e.label), delayed: !!e.delayed })),
  }
}
