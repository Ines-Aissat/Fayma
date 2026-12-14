import { Link } from 'react-router-dom'
import { AlertTriangle, AlertCircle } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'

// Compact, gentle alert with one clear next step.
export default function AlertCard({ alert }) {
  const { t, tl, fmtMoney, fmtDate } = useApp()
  const critical = alert.severity === 'critical'
  const Icon = critical ? AlertTriangle : AlertCircle
  const gap = alert.shortfall > 0 ? `${t('shortfall')} ${fmtMoney(alert.shortfall)}` : `${t('margin')} ${fmtMoney(alert.projected - alert.threshold)}`
  return (
    <article className={`rounded-2xl p-3.5 ${critical ? 'bg-rose-soft/30 dark:bg-berry/15' : 'bg-amber-50 dark:bg-amber-400/10'}`}>
      <div className="flex items-start gap-2.5">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${critical ? 'text-berry' : 'text-amber-600'}`} aria-hidden />
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium"><span className="sr-only">{t(critical ? 'critical' : 'warning')} : </span>{tl(alert.message)}</p>
          <p className="text-xs text-slate-600 dark:text-slate-300">{fmtDate(alert.date)} · {t('projected')} {fmtMoney(alert.projected)} · {gap}</p>
          <p className="text-xs text-slate-600 dark:text-slate-300">{t('cause')} : {tl(alert.cause)}</p>
          <Link to="/future-events" className="inline-block pt-1 text-xs font-semibold text-brand-dark underline dark:text-teal-soft">{t('checkEvents')}</Link>
        </div>
      </div>
    </article>
  )
}
