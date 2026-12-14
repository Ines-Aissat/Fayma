import { Sparkles, Loader2, CalendarDays } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'

export default function WelcomeSection() {
  const { t, fmtDate, demo, loading, loadDemo } = useApp()
  return (
    <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="mb-1 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
          <CalendarDays className="h-4 w-4" aria-hidden /> {t('today')} · {fmtDate(demo?.today || new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
        <h2 className="text-2xl font-bold sm:text-3xl">{t('hello')}</h2>
        {demo && (
          <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-teal-soft/60 px-3 py-1 text-xs font-semibold text-teal-900 dark:bg-teal/25 dark:text-teal-soft">
            {t('demoBadge')}
          </p>
        )}
      </div>
      <button onClick={loadDemo} disabled={loading}
        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-[#b3345a] disabled:opacity-70">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        {loading ? t('loading') : t('loadDemo')}
      </button>
    </section>
  )
}
