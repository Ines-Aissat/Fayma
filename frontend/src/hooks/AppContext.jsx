import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react'
import { translations, languages } from '../i18n/translations'
import { loadDemoScenario } from '../services/api'
import { buildDemoScenario } from '../data/demoData'
import { useData } from './DataContext'
import { addDaysISO, todayISO } from '../utils/finance'
import { expandRecurringEvents } from '../utils/recurrence'

const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)

// Central place for theme, language and demo data.
export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('fayma-theme') || 'light')
  const [lang, setLang] = useState(() => localStorage.getItem('fayma-lang') || 'fr')
  const data = useData()
  const [loading, setLoading] = useState(false)
  const [apiMode, setApiMode] = useState(null)
  const current = languages.find((l) => l.code === lang)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('fayma-theme', theme)
  }, [theme])
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = current.dir
    localStorage.setItem('fayma-lang', lang)
  }, [lang, current.dir])

  const t = useCallback((k) => translations[lang][k] ?? translations.fr[k] ?? k, [lang])
  const tl = useCallback((o) => (typeof o === 'string' ? o : o ? o[lang] ?? o.fr : ''), [lang])
  const fmtMoney = (n) => `${new Intl.NumberFormat(current.locale, { maximumFractionDigits: 0 }).format(n)} DZD`
  const fmtDate = (d, opts = { day: 'numeric', month: 'short' }) => new Intl.DateTimeFormat(current.locale, opts).format(new Date(d))

  const threshold = data.activeAccounts.reduce((s, a) => s + (a.minThreshold || 0), 0)
  const hasRealData = data.demoLoaded || data.activeAccounts.length > 0 || data.transactions.length > 0 || data.events.length > 0

  const scenario = useMemo(() => {
    if (!hasRealData) return null
    return buildDemoScenario({ events: data.events, initialBalance: data.total, threshold })
  }, [hasRealData, data.events, data.total, threshold])

  const demo = useMemo(() => {
    if (!scenario) return null
    const today = todayISO()
    const from = addDaysISO(today, -30)
    const recent = data.transactions.filter((x) => x.date > from && x.date <= today)
    const sum = (type) => recent.filter((x) => x.type === type).reduce((a, x) => a + x.amount, 0)

    const events = expandRecurringEvents(data.events, today, addDaysISO(today, 90))
      .slice(0, 6)
      .map((o) => ({ date: o.date, type: o.type, amount: o.amount, label: o.label, recurrence: o.recurrence }))

    const baseStart = scenario.rows.find((r) => r.actual != null && r.forecast != null)?.forecast ?? scenario.initialBalance
    const balanceDiff = data.total - baseStart

    const updatedRows = scenario.rows.map((r) => ({
      ...r,
      actual: r.actual != null ? r.actual + balanceDiff : null,
      forecast: r.forecast != null ? r.forecast + balanceDiff : null,
    }))

    return {
      ...scenario,
      today,
      initialBalance: data.total,
      rows: updatedRows,
      events,
      metrics: {
        ...scenario.metrics,
        forecast7: scenario.metrics.forecast7 + balanceDiff,
        monthIncome: sum('income'),
        monthExpenses: sum('expense'),
      },
    }
  }, [scenario, data.transactions, data.events, data.total])

  const loadDemo = async () => {
    setLoading(true)
    await loadDemoScenario()
    data.loadDemoData()
    setLoading(false)
  }

  return (
    <AppContext.Provider value={{ theme, setTheme, lang, setLang, dir: current.dir, t, tl, fmtMoney, fmtDate, demo, today: scenario?.today || todayISO(), loading, loadDemo, apiMode, setApiMode }}>
      {children}
    </AppContext.Provider>
  )
}