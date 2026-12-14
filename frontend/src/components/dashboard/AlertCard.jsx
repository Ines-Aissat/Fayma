import { AlertTriangle, AlertCircle } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'

export default function AlertCard({ alert }) {
  const { t, tl, fmtMoney, fmtDate } = useApp()
  const critical = alert.severity === 'critical'
  const Icon = critical ? AlertTriangle : AlertCircle
  const Row = ({ label, value, strong }) => (
    <div><dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt><dd className={`text-sm tabular-nums ${strong ? 'font-bold text-brand' : 'font-semibold'}`}>{value}</dd></div>
  )
  return (
    <article className={`rounded-2xl border p-4 ${critical ? 'border-brand/40 bg-brand/5' : 'border-amber-400/50 bg-amber-50 dark:bg-amber-400/10'}`}>
      <div className="mb-2 flex items-center gap-2">
        <Icon className={`h-5 w-5 ${critical ? 'text-brand' : 'text-amber-600'}`} aria-hidden />
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${critical ? 'bg-brand text-white' : 'bg-amber-500 text-white'}`}>{t(critical ? 'critical' : 'warning')}</span>
      </div>
      <p className="mb-3 text-sm font-medium">{tl(alert.message)}</p>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Row label={t('alertDate')} value={fmtDate(alert.date)} />
        <Row label={t('projected')} value={fmtMoney(alert.projected)} />
        <Row label={t('minThreshold')} value={fmtMoney(alert.threshold)} />
        {alert.shortfall > 0 ? <Row label={t('shortfall')} value={fmtMoney(alert.shortfall)} strong /> : <Row label={t('margin')} value={fmtMoney(alert.projected - alert.threshold)} />}
      </dl>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300"><b>{t('cause')} :</b> {tl(alert.cause)}</p>
    </article>
  )
}
