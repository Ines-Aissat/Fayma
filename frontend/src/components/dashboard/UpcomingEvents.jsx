import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'

export default function UpcomingEvents({ events }) {
  const { t, tl, fmtMoney, fmtDate } = useApp()
  if (!events.length) return <p className="py-4 text-sm text-slate-500">{t('noEvents')}</p>
  return (
    <ul className="divide-y divide-teal-soft/40 dark:divide-white/10">
      {events.map((e, i) => {
        const inc = e.type === 'income'
        const Icon = inc ? ArrowDownLeft : ArrowUpRight
        return (
          <li key={i} className="flex items-center gap-3 py-3">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${inc ? 'bg-teal-soft/60 text-brand-dark dark:bg-brand/20 dark:text-teal-soft' : 'bg-rose-soft/40 text-berry dark:bg-berry/20 dark:text-rose-soft'}`}><Icon className="h-4 w-4" aria-hidden /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{tl(e.label)}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{fmtDate(e.date)} · {t(inc ? 'incoming' : 'outgoing')}</p>
            </div>
            <span className={`text-sm font-semibold tabular-nums ${inc ? 'text-brand-dark dark:text-teal-soft' : 'text-berry'}`}>{inc ? '+' : '−'}{fmtMoney(e.amount)}</span>
          </li>
        )
      })}
    </ul>
  )
}
