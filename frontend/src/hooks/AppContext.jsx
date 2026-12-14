import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { translations, languages } from '../i18n/translations'
import { loadDemoScenario } from '../services/api'

const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)

// Central place for theme, language and demo data.
export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('fayma-theme') || 'light')
  const [lang, setLang] = useState(() => localStorage.getItem('fayma-lang') || 'fr')
  const [demo, setDemo] = useState(null)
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
  const tl = useCallback((o) => (o ? o[lang] ?? o.fr : ''), [lang]) // pick text from {fr,en,ar}
  const fmtMoney = (n) => `${new Intl.NumberFormat(current.locale, { maximumFractionDigits: 0 }).format(n)} DZD`
  const fmtDate = (d, opts = { day: 'numeric', month: 'short' }) => new Intl.DateTimeFormat(current.locale, opts).format(new Date(d))

  const loadDemo = async () => {
    setLoading(true)
    setDemo(await loadDemoScenario())
    setLoading(false)
  }

  return (
    <AppContext.Provider value={{ theme, setTheme, lang, setLang, dir: current.dir, t, tl, fmtMoney, fmtDate, demo, loading, loadDemo }}>
      {children}
    </AppContext.Provider>
  )
}
