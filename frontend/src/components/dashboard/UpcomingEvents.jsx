import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'

export default function UpcomingEvents({ events }) {
  const { t, tl, fmtMoney, fmtDate } = useApp()
  return (
    <ul className="divide-y divide-rose-soft/30 dark:divide-white/10">
      {events.map((e, i) => {
        const inc = e.type === 'income'
        const Icon = inc ? ArrowDownLeft : ArrowUpRight
        return (
          <li key={i} className="flex items-center gap-3 py-3">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${inc ? 'bg-teal-soft/60 text-teal dark:bg-teal/20' : 'bg-rose-soft/50 text-brand dark:bg-brand/20'}`}><Icon className="h-5 w-5" aria-hidden /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{tl(e.label)}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{fmtDate(e.date)} · {t(inc ? 'incoming' : 'outgoing')}</p>
            </div>
            <span className={`text-sm font-bold tabular-nums ${inc ? 'text-teal' : 'text-brand'}`}>{inc ? '+' : '−'}{fmtMoney(e.amount)}</span>
          </li>
        )
      })}
    </ul>
  )
}
