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
