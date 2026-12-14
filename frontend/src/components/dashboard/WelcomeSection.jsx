import { Link } from 'react-router-dom'
import { Sparkles, Loader2, CalendarDays, Plus, CheckCircle2, Eye } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'
import { useAuth } from '../../hooks/AuthContext'
import { primaryBtn, ghostBtn } from '../ui/Field'

// Friendly greeting, a calm one-line status and quick actions.
export default function WelcomeSection() {
  const { t, fmtDate, demo, loading, loadDemo } = useApp()
  const { user, isDemo } = useAuth()
  const name = (isDemo ? t('merchant') : user?.name) || ''
  const watch = demo?.alerts.length ?? 0
  return (
    <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="space-y-2">
        <p className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
          <CalendarDays className="h-4 w-4" aria-hidden /> {fmtDate(demo?.today || new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
        <h2 className="text-2xl font-bold sm:text-3xl">{t('helloName').replace('{name}', name)}</h2>
        {demo && (watch === 0
          ? <p className="inline-flex items-center gap-2 rounded-full bg-teal-soft/60 px-3 py-1 text-sm font-medium text-teal-900 dark:bg-brand/20 dark:text-teal-soft"><CheckCircle2 className="h-4 w-4" aria-hidden />{t('statusOk')}</p>
          : <p className="inline-flex items-center gap-2 rounded-full bg-rose-soft/40 px-3 py-1 text-sm font-medium text-[#8f2646] dark:bg-berry/20 dark:text-rose-soft"><Eye className="h-4 w-4" aria-hidden />{watch} {t('watchPoints')}</p>)}
        {demo && <p className="text-xs text-slate-500 dark:text-slate-400">{t('demoBadge')}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link to="/transactions?new=1" className={primaryBtn}><Plus className="h-4 w-4" aria-hidden />{t('addTransaction')}</Link>
        <Link to="/future-events?new=1" className={ghostBtn}><Plus className="h-4 w-4" aria-hidden />{t('planEvent')}</Link>
        {!demo && (
          <button onClick={loadDemo} disabled={loading} className={`${ghostBtn} border-berry/40 text-berry hover:bg-rose-soft/20`}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{loading ? t('loading') : t('loadDemo')}
          </button>
        )}
      </div>
    </section>
  )
}
