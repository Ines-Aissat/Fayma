import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react'
import { translations, languages } from '../i18n/translations'
import { loadDemoScenario } from '../services/api'
import { buildDemoScenario } from '../data/demoData'
import { useData } from './DataContext'
import { effectiveDate, addDaysISO } from '../utils/finance'

const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)

// Central place for theme, language and demo data.
export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('fayma-theme') || 'light')
  const [lang, setLang] = useState(() => localStorage.getItem('fayma-lang') || 'fr')
  const data = useData()
  const [loading, setLoading] = useState(false)
  const current = languages.find((l) => l.code === lang)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('fayma-theme', theme)
  }, [theme])
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = current.dir // RTL for Arabic
    localStorage.setItem('fayma-lang', lang)
  }, [lang, current.dir])

  const t = useCallback((k) => translations[lang][k] ?? translations.fr[k] ?? k, [lang])
  const tl = useCallback((o) => (typeof o === 'string' ? o : o ? o[lang] ?? o.fr : ''), [lang]) // pick text from {fr,en,ar}
  const fmtMoney = (n) => `${new Intl.NumberFormat(current.locale, { maximumFractionDigits: 0 }).format(n)} DZD`
  const fmtDate = (d, opts = { day: 'numeric', month: 'short' }) => new Intl.DateTimeFormat(current.locale, opts).format(new Date(d))

  // Mock forecast (rows/alerts/text) stays static; balances, events and monthly totals come from the shared store.
  const scenario = useMemo(() => (data.demoLoaded ? buildDemoScenario() : null), [data.demoLoaded])
  const demo = useMemo(() => {
    if (!scenario) return null
    const today = scenario.today, from = addDaysISO(today, -30)
    const recent = data.transactions.filter((x) => x.date > from && x.date <= today)
    const sum = (type) => recent.filter((x) => x.type === type).reduce((a, x) => a + x.amount, 0)
    const events = data.events.filter((e) => effectiveDate(e) >= today).sort((a, b) => effectiveDate(a).localeCompare(effectiveDate(b)))
      .slice(0, 6).map((e) => ({ date: effectiveDate(e), type: e.type, amount: e.amount, label: e.label }))
    return { ...scenario, initialBalance: data.total, events, metrics: { ...scenario.metrics, monthIncome: sum('income'), monthExpenses: sum('expense') } }
  }, [scenario, data.transactions, data.events, data.total])

  const loadDemo = async () => {
    setLoading(true)
    await loadDemoScenario()
    data.loadDemoData()
    setLoading(false)
  }

  return (
    <AppContext.Provider value={{ theme, setTheme, lang, setLang, dir: current.dir, t, tl, fmtMoney, fmtDate, demo, loading, loadDemo }}>
      {children}
    </AppContext.Provider>
  )
}
