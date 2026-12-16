import { CalendarDays, CheckCircle2, Eye } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'
import { useAuth } from '../../hooks/AuthContext'

// Friendly greeting and a calm one-line status.
export default function WelcomeSection() {
  const { t, fmtDate, today } = useApp()
  const { user } = useAuth()
  const name = user?.name || ''
  const watch = 0

  return (
    <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="space-y-2">
        <p className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
          <CalendarDays className="h-4 w-4" aria-hidden />{' '}
          {fmtDate(today || new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
        <h2 className="text-2xl font-bold sm:text-3xl">{t('helloName').replace('{name}', name)}</h2>
        {watch === 0 ? (
          <p className="inline-flex items-center gap-2 rounded-full bg-teal-soft/60 px-3 py-1 text-sm font-medium text-teal-900 dark:bg-teal/20 dark:text-teal-soft">
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            {t('statusOk')}
          </p>
        ) : (
          <p className="inline-flex items-center gap-2 rounded-full bg-rose-soft/40 px-3 py-1 text-sm font-medium text-[#8f2646] dark:bg-berry/20 dark:text-rose-soft">
            <Eye className="h-4 w-4" aria-hidden />
            {watch} {t('watchPoints')}
          </p>
        )}
      </div>
    </section>
  )
}