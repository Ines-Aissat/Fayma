import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, Moon, Sun, Bell, AlertTriangle, CheckCircle2, X } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'
import { useData } from '../../hooks/DataContext'
import { useForecast } from '../../hooks/useForecast'
import ProfileMenu from './ProfileMenu'
import { languages } from '../../i18n/translations'

const titles = { '/': 'dashboard', '/transactions': 'transactions', '/accounts': 'accounts', '/future-events': 'futureEvents', '/forecasts': 'forecasts' }
const fill = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '')

export default function Header({ onMenu }) {
  const { t, tl, fmtMoney, fmtDate, theme, setTheme, lang, setLang, demo, apiMode } = useApp()
  const { demoLoaded, activeAccounts, balanceOf } = useData()
  const fc = useForecast(30)
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const popRef = useRef(null)

  // Fermer le pop-up quand on clique en dehors
  useEffect(() => {
    const onOutside = (e) => { if (popRef.current && !popRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [])

  // 1. Alertes de comptes déjà sous leur seuil minimal
  const accountAlerts = activeAccounts
    .filter((a) => balanceOf(a) < (a.minThreshold || 0))
    .map((a) => ({
      id: `acc-${a.id}`,
      title: a.name,
      detail: `${t('belowThreshold')} · ${fmtMoney(balanceOf(a))} / ${fmtMoney(a.minThreshold || 0)}`,
      link: '/accounts',
      linkText: t('accounts'),
      critical: true,
    }))

  // 2. Alertes issues du moteur de prévision (Live API ou fallback)
  const res = fc.result
  const forecastAlerts = res && res.alertType !== 'none'
    ? (res.alerts.length ? res.alerts : [{ type: res.alertType, date: res.daily?.[0]?.date }]).map((a, i) => ({
        id: `fc-${i}`,
        title: fill(t('alertMsg_' + (a.type || res.alertType)), {
          date: a.date ? fmtDate(a.date, { day: 'numeric', month: 'long', timeZone: 'UTC' }) : '',
        }),
        detail: `${t('minThreshold')} ${fmtMoney(res.minThreshold)} · ${t('fcMin')} ${fmtMoney(res.minimumBalance)}`,
        link: '/forecasts',
        linkText: t('forecasts'),
        critical: (a.type || res.alertType) === 'immediate',
      }))
    : !res && demo?.alerts?.length
      ? demo.alerts.map((a, i) => ({
          id: `demo-${i}`,
          title: tl(a.message),
          detail: `${fmtDate(a.date)} · ${t('projected')} ${fmtMoney(a.projected)}`,
          link: '/future-events',
          linkText: t('checkEvents'),
          critical: a.severity === 'critical',
        }))
      : []

  const alerts = [...accountAlerts, ...forecastAlerts]
  const btn = 'flex h-10 w-10 items-center justify-center rounded-xl border border-rose-soft/40 bg-white text-slate-600 transition hover:bg-rose-soft/20 dark:border-white/10 dark:bg-[#211D26] dark:text-slate-300 dark:hover:bg-white/10'

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-rose-soft/40 bg-[#FBF7F8]/90 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-[#17141A]/90 sm:px-6 lg:px-8">
      <button onClick={onMenu} aria-label={t('openMenu')} className={`${btn} lg:hidden`}><Menu className="h-5 w-5" /></button>
      <h1 className="flex-1 truncate text-lg font-semibold">{t(titles[pathname] || 'dashboard')}</h1>
      {demoLoaded && pathname !== '/forecasts' && <span className="hidden shrink-0 rounded-full bg-rose-soft/40 px-3 py-1 text-xs font-semibold text-[#8f2646] dark:bg-berry/20 dark:text-rose-soft md:inline">{t('syntheticData')}</span>}
      {apiMode && pathname !== '/forecasts' && <span role="status" title={t(apiMode === 'live' ? 'liveApiHint' : 'modeDemoHint')} className={`hidden shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold sm:inline-flex ${apiMode === 'live' ? 'bg-teal-soft/60 text-teal-dark dark:bg-teal/20 dark:text-teal-soft' : 'bg-amber-100 text-amber-800 dark:bg-amber-400/20 dark:text-amber-200'}`}><span className={`h-2 w-2 rounded-full ${apiMode === 'live' ? 'bg-teal' : 'bg-amber-500'}`} aria-hidden />{t(apiMode === 'live' ? 'liveApi' : 'modeDemo')}</span>}
      <div role="group" aria-label={t('language')} className="flex rounded-xl border border-rose-soft/40 bg-white p-0.5 dark:border-white/10 dark:bg-[#211D26]">
        {languages.map((l) => (
          <button key={l.code} onClick={() => setLang(l.code)} aria-pressed={lang === l.code}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${lang === l.code ? 'bg-brand text-white' : 'text-slate-500 hover:text-brand dark:text-slate-400'}`}>{l.label}</button>
        ))}
      </div>
      <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={t('theme')} className={btn}>
        {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </button>

      {/* Cloche + Pop-up des alertes */}
      <div className="relative" ref={popRef}>
        <button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={t('notifications')}
          className={`${btn} relative`}
        >
          <Bell className="h-5 w-5" />
          {alerts.length > 0 && (
            <span className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-berry px-1 text-[11px] font-bold text-white ring-2 ring-white dark:ring-[#211D26]">
              {alerts.length}
            </span>
          )}
        </button>

        {open && (
          <div
            role="dialog"
            aria-label={t('notifications')}
            className="absolute end-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-rose-soft/50 bg-white p-4 shadow-xl dark:border-white/10 dark:bg-[#211D26] sm:w-96"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{t('fcAlertsTitle')}</h3>
              <button onClick={() => setOpen(false)} aria-label={t('close')} className="rounded-lg p-1 text-slate-400 hover:bg-rose-soft/20 hover:text-slate-600 dark:hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>

            {alerts.length === 0 ? (
              <p className="flex items-center gap-2 rounded-xl bg-teal-soft/40 p-3 text-xs text-slate-700 dark:bg-teal/15 dark:text-slate-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-teal" aria-hidden />
                {t('alertMsg_none')}
              </p>
            ) : (
              <ul className="max-h-80 space-y-2.5 overflow-y-auto">
                {alerts.map((a) => (
                  <li key={a.id} className={`rounded-xl p-3 ${a.critical ? 'bg-rose-soft/30 dark:bg-berry/15' : 'bg-amber-50 dark:bg-amber-400/10'}`}>
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className={`mt-0.5 h-4 w-4 shrink-0 ${a.critical ? 'text-berry' : 'text-amber-600'}`} aria-hidden />
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-xs font-semibold leading-snug">{a.title}</p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300">{a.detail}</p>
                        <Link
                          to={a.link}
                          onClick={() => setOpen(false)}
                          className="inline-block pt-0.5 text-[11px] font-semibold text-teal-dark underline dark:text-teal-soft"
                        >
                          {a.linkText}
                        </Link>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <ProfileMenu />
    </header>
  )
}