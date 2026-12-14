import { useLocation } from 'react-router-dom'
import { Menu, Moon, Sun, Bell } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'
import { languages } from '../../i18n/translations'

const titles = { '/': 'dashboard', '/transactions': 'transactions', '/accounts': 'accounts', '/future-events': 'futureEvents', '/forecasts': 'forecasts' }

export default function Header({ onMenu }) {
  const { t, theme, setTheme, lang, setLang, demo } = useApp()
  const { pathname } = useLocation()
  const btn = 'flex h-10 w-10 items-center justify-center rounded-xl border border-rose-soft/40 bg-white text-slate-600 transition hover:bg-rose-soft/20 dark:border-white/10 dark:bg-[#211D26] dark:text-slate-300 dark:hover:bg-white/10'
  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-rose-soft/30 bg-[#FBF7F8]/90 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-[#17141A]/90 sm:px-6 lg:px-8">
      <button onClick={onMenu} aria-label={t('openMenu')} className={`${btn} lg:hidden`}><Menu className="h-5 w-5" /></button>
      <h1 className="flex-1 truncate text-lg font-semibold">{t(titles[pathname] || 'dashboard')}</h1>
      <div role="group" aria-label={t('language')} className="flex rounded-xl border border-rose-soft/40 bg-white p-0.5 dark:border-white/10 dark:bg-[#211D26]">
        {languages.map((l) => (
          <button key={l.code} onClick={() => setLang(l.code)} aria-pressed={lang === l.code}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${lang === l.code ? 'bg-brand text-white' : 'text-slate-500 hover:text-brand dark:text-slate-400'}`}>{l.label}</button>
        ))}
      </div>
      <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={t('theme')} className={btn}>
        {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </button>
      <button aria-label={t('notifications')} className={`${btn} relative`}>
        <Bell className="h-5 w-5" />
        {demo && demo.alerts.length > 0 && <span className="absolute end-2 top-2 h-2.5 w-2.5 rounded-full bg-brand ring-2 ring-white dark:ring-[#211D26]" />}
      </button>
      <div className="hidden items-center gap-2.5 sm:flex" title={t('merchant')}>
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-soft font-semibold text-teal-900">M</span>
        <span className="text-sm font-medium">{t('merchant')}</span>
      </div>
    </header>
  )
}
