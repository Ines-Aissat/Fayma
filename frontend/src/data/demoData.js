// SYNTHETIC / SIMULATED data for the demo. Not real merchant data.
const TODAY = '2026-12-14'
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }

export const demoEvents = [
  { date: '2026-12-18', type: 'income', amount: 45000, label: { fr: 'Règlement client (kridi)', en: 'Customer payment (kridi)', ar: 'تسديد زبون (كريدي)' }, delayed: false },
  { date: '2026-12-20', type: 'expense', amount: 60000, label: { fr: 'Loyer du local', en: 'Shop rent', ar: 'إيجار المحل' }, delayed: false },
  { date: '2026-12-22', type: 'expense', amount: 85000, label: { fr: 'Facture fournisseur', en: 'Supplier invoice', ar: 'فاتورة المورد' }, delayed: false },
  { date: '2026-12-28', type: 'expense', amount: 72000, label: { fr: 'Salaires des employés', en: 'Employee salaries', ar: 'رواتب العمال' }, delayed: false },
  { date: '2027-01-05', type: 'income', amount: 38000, label: { fr: 'Règlement client (kridi)', en: 'Customer payment (kridi)', ar: 'تسديد زبون (كريدي)' }, delayed: false },
]

export const demoTransactions = [
  { date: '2026-12-12', type: 'income', amount: 42000, label: 'Ventes caisse POS' },
  { date: '2026-12-10', type: 'expense', amount: 18500, label: 'Achat marchandises' },
  { date: '2026-12-07', type: 'income', amount: 39500, label: 'Ventes caisse POS' },
]

export function buildDemoScenario() {
  const initialBalance = 165000, threshold = 50000
  const wiggle = (i) => Math.round(Math.sin(i * 1.7) * 4000 + Math.cos(i * 0.9) * 2500)
  // History: 30 past days ending today
  const rows = []
  for (let i = -30; i <= 0; i++) {
    const bal = Math.round(initialBalance - (-i) * 1500 + wiggle(i))
    rows.push({ date: addDays(TODAY, i), actual: i === 0 ? initialBalance : bal })
  }
  // Forecast: 30 days, mock values (the real ones will come from the backend)
  let bal = initialBalance
  for (let d = 1; d <= 30; d++) {
    const date = addDays(TODAY, d)
    bal += 3200 + Math.round(Math.sin(d) * 600)
    demoEvents.filter((e) => e.date === date).forEach((e) => { bal += e.type === 'income' ? e.amount : -e.amount })
    const spread = Math.round(2900 * Math.sqrt(d))
    rows.push({ date, forecast: bal, p10: bal - spread, p90: bal + spread, band: [bal - spread, bal + spread] })
  }
  rows[30].forecast = initialBalance; rows[30].p10 = rows[30].p90 = initialBalance; rows[30].band = [initialBalance, initialBalance]
  const at = (date) => rows.find((r) => r.date === date)
  const low = rows.filter((r) => r.forecast != null && r.date > TODAY).reduce((a, b) => (b.forecast < a.forecast ? b : a))
  const alerts = [
    {
      id: 1, severity: 'critical', date: low.date, projected: low.forecast, threshold, shortfall: Math.max(0, threshold - low.forecast),
      cause: { fr: 'versement des salaires des employés', en: 'employee salary payment', ar: 'دفع رواتب العمال' },
      message: {
        fr: `Attention : votre solde pourrait passer sous votre seuil minimal le ${new Date(low.date).getUTCDate()} décembre.`,
        en: `Warning: your balance could fall below your minimum threshold on December ${new Date(low.date).getUTCDate()}.`,
        ar: `تنبيه: قد ينخفض رصيدك عن الحد الأدنى يوم ${new Date(low.date).getUTCDate()} ديسمبر.`,
      },
    },
    {
      id: 2, severity: 'warning', date: '2026-12-22', projected: at('2026-12-22').forecast, threshold, shortfall: 0,
      cause: { fr: 'facture fournisseur après le loyer du local', en: 'supplier invoice following the shop rent', ar: 'فاتورة المورد بعد إيجار المحل' },
      message: {
        fr: 'Votre marge se réduit le 22 décembre, après le loyer et la facture fournisseur.',
        en: 'Your margin narrows on December 22, after rent and the supplier invoice.',
        ar: 'يتقلص هامشك يوم 22 ديسمبر بعد الإيجار وفاتورة المورد.',
      },
    },
  ]
  return {
    synthetic: true, today: TODAY, initialBalance, threshold, rows, alerts, events: demoEvents, transactions: demoTransactions,
    metrics: { monthIncome: 412000, monthExpenses: 318000, forecast7: at(addDays(TODAY, 7)).forecast, forecast30: at(addDays(TODAY, 30)).forecast },
    explanation: {
      fr: 'Votre trésorerie semble stable cette semaine. Cependant, une dépense importante prévue le 20 décembre pourrait réduire votre solde disponible. Pensez à vérifier vos règlements clients avant cette échéance.',
      en: 'Your cash position looks stable this week. However, a large expense planned on December 20 could reduce your available balance. Consider checking your customer payments before that date.',
      ar: 'تبدو خزينتك مستقرة هذا الأسبوع. غير أن مصروفاً كبيراً مبرمجاً يوم 20 ديسمبر قد يخفض رصيدك المتاح. فكّر في مراجعة مستحقات زبائنك قبل هذا الموعد.',
    },
  }
}

// ---- Phase 2: synthetic accounts, transactions and future events (SIMULATED) ----
export function buildDemoStore() {
  const A = { main: 'ACC-0001', bank: 'ACC-0002', second: 'ACC-0003' }
  const txs = []
  const add = (i, type, amount, label, category, accountId, notes = '') => txs.push({ date: addDays(TODAY, i), type, amount, label, category, accountId, notes })
  for (let i = -29; i <= -1; i++) add(i, 'income', 10500 + Math.abs(Math.round(Math.sin(i * 2.3) * 4200)), 'Ventes caisse POS', 'sales', ((i % 10) + 10) % 10 === 0 ? A.second : ((i % 10) + 10) % 10 < 5 ? A.main : A.bank)
  ;[[-27, 62000, 'bank'], [-20, 71000, 'main'], [-13, 58000, 'bank'], [-6, 66000, 'main']].forEach(([i, a, k]) => add(i, 'expense', a, 'Achat marchandises - grossiste', 'supplier', A[k], k === 'bank' ? 'Paiement par chèque' : 'Paiement en espèces'))
  add(-24, 'expense', 60000, 'Loyer du local', 'rent', A.bank)
  add(-16, 'expense', 72000, 'Salaires des employés', 'salaries', A.bank)
  add(-11, 'expense', 14500, 'Facture Sonelgaz', 'utilities', A.bank)
  add(-9, 'expense', 4800, 'Abonnement internet', 'utilities', A.main)
  add(-4, 'expense', 6200, 'Achat emballages', 'supplier', A.main)
  add(-2, 'expense', 9000, 'Impôts (IFU)', 'taxes', A.bank)
  add(-22, 'income', 25000, 'Règlement client kridi - Karim B.', 'kridi', A.bank)
  add(-8, 'income', 18000, 'Règlement client kridi - Samira H.', 'kridi', A.bank)
  add(-3, 'income', 22000, 'Règlement client kridi - Nassim A.', 'kridi', A.bank)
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
  const cat = ['kridi', 'rent', 'supplier', 'salaries', 'kridi']
  const events = demoEvents.map((e, i) => ({ ...e, id: `EV-${String(i + 1).padStart(4, '0')}`, category: cat[i], accountId: e.type === 'income' ? A.bank : A.bank, notes: '', simulatedDate: null, delayDays: 0 }))
  events.push({ id: 'EV-0006', date: '2026-12-25', type: 'expense', amount: 5000, label: { fr: 'Abonnement internet', en: 'Internet subscription', ar: 'اشتراك الإنترنت' }, category: 'utilities', accountId: A.main, notes: '', delayed: false, simulatedDate: null, delayDays: 0 })
  return { demoLoaded: true, accounts, transactions, events, nextTx: transactions.length + 1, nextEv: 7, nextAcc: 4 }
}
