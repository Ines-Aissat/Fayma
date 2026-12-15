import { expandRecurringEvents } from '../utils/recurrence'
// SYNTHETIC / SIMULATED data for the demo. Not real merchant data.
const TODAY = '2026-12-14'
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }

const L = (fr, en, ar) => ({ fr, en, ar })
// Same fields as the backend contract: date, type, amount, category, label, recurrence, end_date (+ local `acc`).
export const demoEvents = [
  { date: '2026-12-18', type: 'income', amount: 45000, category: 'credit_client', label: L('Règlement client (kridi)', 'Customer payment (kridi)', 'تسديد زبون (كريدي)'), recurrence: 'none', end_date: null, delayed: false, acc: 'bank' },
  { date: '2026-12-20', type: 'expense', amount: 60000, category: 'loyer', label: L('Loyer du local', 'Shop rent', 'إيجار المحل'), recurrence: 'monthly', end_date: null, delayed: false, acc: 'bank' },
  { date: '2026-12-22', type: 'expense', amount: 85000, category: 'fournisseur', label: L('Facture fournisseur', 'Supplier invoice', 'فاتورة المورد'), recurrence: 'none', end_date: null, delayed: false, acc: 'bank' },
  { date: '2026-12-25', type: 'expense', amount: 5000, category: 'charges', label: L('Abonnement internet', 'Internet subscription', 'اشتراك الإنترنت'), recurrence: 'monthly', end_date: '2027-06-30', delayed: false, acc: 'main' },
  { date: '2026-12-28', type: 'expense', amount: 72000, category: 'salaires', label: L('Salaires des employés', 'Employee salaries', 'رواتب العمال'), recurrence: 'monthly', end_date: null, delayed: false, acc: 'bank' },
  { date: '2027-01-05', type: 'income', amount: 38000, category: 'credit_client', label: L('Règlement client (kridi)', 'Customer payment (kridi)', 'تسديد زبون (كريدي)'), recurrence: 'none', end_date: null, delayed: false, acc: 'bank' },
  { date: '2027-01-15', type: 'expense', amount: 9000, category: 'impots_taxes', label: L('Acompte impôts (IFU)', 'Tax instalment (IFU)', 'دفعة الضرائب (IFU)'), recurrence: 'quarterly', end_date: '2027-12-31', delayed: false, acc: 'bank' },
]

export const demoTransactions = [
  { date: '2026-12-12', type: 'income', amount: 42000, label: 'Ventes caisse POS' },
  { date: '2026-12-10', type: 'expense', amount: 18500, label: 'Achat marchandises' },
  { date: '2026-12-07', type: 'income', amount: 39500, label: 'Ventes caisse POS' },
]

const lab = (l) => (typeof l === 'string' ? { fr: l, en: l, ar: l } : { fr: l.fr, en: l.en ?? l.fr, ar: l.ar ?? l.fr })
const LOC = { fr: 'fr-FR', en: 'en-GB', ar: 'ar-DZ' }
const dayName = (iso, l) => new Intl.DateTimeFormat(LOC[l], { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'))
const msg = (f) => ({ fr: f('fr'), en: f('en'), ar: f('ar') })

// Mock forecast (NOT a real model): the real one will come from POST /api/forecast.
// It reacts to the merchant's events (recurring ones are expanded into occurrences) so the demo stays coherent.
export function buildDemoScenario({ events = demoEvents, initialBalance = 165000, threshold = 50000 } = {}) {
  const wiggle = (i) => Math.round(Math.sin(i * 1.7) * 4000 + Math.cos(i * 0.9) * 2500)
  const rows = []
  for (let i = -30; i <= 0; i++) {
    const bal = Math.round(initialBalance - (-i) * 1500 + wiggle(i))
    rows.push({ date: addDays(TODAY, i), actual: i === 0 ? initialBalance : bal })
  }
  const occ = expandRecurringEvents(events, addDays(TODAY, 1), addDays(TODAY, 30))
  let bal = initialBalance
  for (let d = 1; d <= 30; d++) {
    const date = addDays(TODAY, d)
    bal += 3200 + Math.round(Math.sin(d) * 600)
    occ.filter((o) => o.date === date).forEach((o) => { bal += o.type === 'income' ? o.amount : -o.amount })
    const spread = Math.round(2900 * Math.sqrt(d))
    rows.push({ date, forecast: bal, p10: bal - spread, p90: bal + spread, band: [bal - spread, bal + spread] })
  }
  rows[30].forecast = initialBalance; rows[30].p10 = rows[30].p90 = initialBalance; rows[30].band = [initialBalance, initialBalance]
  const at = (date) => rows.find((r) => r.date === date)
  const low = rows.slice(31).reduce((a, b) => (b.forecast < a.forecast ? b : a))
  const expenses = occ.filter((o) => o.type === 'expense')
  const alerts = []
  if (low.forecast < threshold) {
    const before = (days) => expenses.filter((o) => o.date <= low.date && o.date >= addDays(low.date, -days)).sort((a, b) => b.amount - a.amount)[0]
    const culprit = before(3) || before(10) // the expense right before the low point, else the biggest one just before
    alerts.push({
      id: 1, severity: 'critical', date: low.date, projected: low.forecast, threshold, shortfall: threshold - low.forecast,
      cause: culprit ? lab(culprit.label) : { fr: 'dépenses prévues', en: 'planned expenses', ar: 'مصاريف مخطط لها' },
      message: msg((l) => ({ fr: `Attention : votre solde pourrait passer sous votre seuil minimal le ${dayName(low.date, l)}.`, en: `Warning: your balance could fall below your minimum threshold on ${dayName(low.date, l)}.`, ar: `تنبيه: قد ينخفض رصيدك عن الحد الأدنى يوم ${dayName(low.date, l)}.` })[l]),
    })
  }
  const big = [...expenses].sort((a, b) => b.amount - a.amount)[0]
  if (big && !(alerts.length && big.date === low.date)) {
    const after = at(big.date).forecast
    if (after >= threshold && after < threshold * 2) {
      alerts.push({
        id: 2, severity: 'warning', date: big.date, projected: after, threshold, shortfall: 0, cause: lab(big.label),
        message: msg((l) => ({ fr: `Votre marge se réduit le ${dayName(big.date, l)}, après « ${lab(big.label).fr} ».`, en: `Your margin narrows on ${dayName(big.date, l)}, after "${lab(big.label).en}".`, ar: `يتقلص هامشك يوم ${dayName(big.date, l)} بعد «${lab(big.label).ar}».` })[l]),
      })
    }
  }
  const first = alerts[0]
  const explanation = !first
    ? { fr: 'Votre trésorerie semble stable sur les 30 prochains jours. Continuez à saisir vos échéances pour garder des prévisions fiables.', en: 'Your cash position looks stable for the next 30 days. Keep entering your due dates to keep forecasts reliable.', ar: 'تبدو خزينتك مستقرة خلال الثلاثين يوماً القادمة. واصل إدخال مواعيدك للحفاظ على دقة التوقعات.' }
    : msg((l) => ({
      fr: `Votre trésorerie semble stable pour l’instant. Cependant, « ${first.cause.fr} » prévu le ${dayName(first.date, l)} pourrait réduire votre solde disponible. Pensez à vérifier vos règlements clients avant cette échéance.`,
      en: `Your cash position looks stable for now. However, "${first.cause.en}" planned on ${dayName(first.date, l)} could reduce your available balance. Consider checking your customer payments before that date.`,
      ar: `تبدو خزينتك مستقرة حالياً. غير أن «${first.cause.ar}» المبرمج يوم ${dayName(first.date, l)} قد يخفض رصيدك المتاح. فكّر في مراجعة مستحقات زبائنك قبل هذا الموعد.`,
    })[l])
  return {
    synthetic: true, today: TODAY, initialBalance, threshold, rows, alerts, events, transactions: demoTransactions,
    metrics: { monthIncome: 412000, monthExpenses: 318000, forecast7: at(addDays(TODAY, 7)).forecast, forecast30: at(addDays(TODAY, 30)).forecast },
    explanation,
  }
}

// ---- Phase 2: synthetic accounts, transactions and future events (SIMULATED) ----
export function buildDemoStore() {
  const A = { main: 'ACC-0001', bank: 'ACC-0002', second: 'ACC-0003' }
  const txs = []
  const add = (i, type, amount, label, category, accountId, notes = '') => txs.push({ date: addDays(TODAY, i), type, amount, label, category, accountId, notes })
  for (let i = -29; i <= -1; i++) add(i, 'income', 10500 + Math.abs(Math.round(Math.sin(i * 2.3) * 4200)), 'Ventes caisse POS', 'vente', ((i % 10) + 10) % 10 === 0 ? A.second : ((i % 10) + 10) % 10 < 5 ? A.main : A.bank)
  ;[[-27, 62000, 'bank'], [-20, 71000, 'main'], [-13, 58000, 'bank'], [-6, 66000, 'main']].forEach(([i, a, k]) => add(i, 'expense', a, 'Achat marchandises - grossiste', 'fournisseur', A[k], k === 'bank' ? 'Paiement par chèque' : 'Paiement en espèces'))
  add(-24, 'expense', 60000, 'Loyer du local', 'loyer', A.bank)
  add(-16, 'expense', 72000, 'Salaires des employés', 'salaires', A.bank)
  add(-11, 'expense', 14500, 'Facture Sonelgaz', 'charges', A.bank)
  add(-9, 'expense', 4800, 'Abonnement internet', 'charges', A.main)
  add(-4, 'expense', 6200, 'Achat emballages', 'fournisseur', A.main)
  add(-2, 'expense', 9000, 'Impôts (IFU)', 'impots_taxes', A.bank)
  add(-22, 'income', 25000, 'Règlement client kridi - Karim B.', 'credit_client', A.bank)
  add(-8, 'income', 18000, 'Règlement client kridi - Samira H.', 'credit_client', A.bank)
  add(-3, 'income', 22000, 'Règlement client kridi - Nassim A.', 'credit_client', A.bank)
  txs.sort((a, b) => b.date.localeCompare(a.date))
  const transactions = txs.map((t, i) => ({ ...t, id: `TX-${String(i + 1).padStart(4, '0')}` }))
  // Opening balances are chosen so the consolidated balance today equals the Phase 1 demo balance (165 000 DZD).
  const net = (id) => transactions.filter((t) => t.accountId === id).reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0)
  const mk = (id, name, type, target, minThreshold, description) => ({ id, name, type, initialBalance: target - net(id), minThreshold, description, createdAt: addDays(TODAY, -90) })
  const accounts = [
    mk(A.main, 'Caisse principale', 'cash', 63000, 15000, 'Caisse du magasin (ventes POS)'),
    mk(A.bank, 'Compte bancaire CPA', 'bank', 62000, 30000, 'Compte professionnel'),
    mk(A.second, 'Caisse secondaire', 'cash', 40000, 5000, 'Caisse du week-end'),
  ]
  const events = demoEvents.map(({ acc, ...e }, i) => ({ ...e, id: `EV-${String(i + 1).padStart(4, '0')}`, accountId: A[acc], notes: '', simulatedDate: null, delayDays: 0 }))
  return { demoLoaded: true, accounts, transactions, events, nextTx: transactions.length + 1, nextEv: events.length + 1, nextAcc: 4 }
}
