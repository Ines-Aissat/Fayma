import { Wallet, TrendingUp, TrendingDown, CalendarCheck, CalendarRange, BellRing, DatabaseZap } from 'lucide-react'
import { useApp } from '../hooks/AppContext'
import WelcomeSection from '../components/dashboard/WelcomeSection'
import StatCard from '../components/dashboard/StatCard'
import ForecastChart from '../components/dashboard/ForecastChart'
import AlertCard from '../components/dashboard/AlertCard'
import UpcomingEvents from '../components/dashboard/UpcomingEvents'
import AssistantInsight from '../components/dashboard/AssistantInsight'

const Panel = ({ title, children }) => (
  <section className="rounded-3xl border border-rose-soft/40 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#211D26]">
    <h3 className="mb-3 text-lg font-semibold">{title}</h3>{children}
  </section>
)

export default function Dashboard() {
  const { t, fmtMoney, demo } = useApp()
  if (!demo) {
    return (
      <>
        <WelcomeSection />
        <div className="rounded-3xl border border-dashed border-rose-soft p-12 text-center dark:border-white/20">
          <DatabaseZap className="mx-auto mb-3 h-10 w-10 text-rose" aria-hidden />
          <h3 className="text-lg font-semibold">{t('emptyTitle')}</h3>
          <p className="mt-1 text-slate-500 dark:text-slate-400">{t('emptyText')}</p>
        </div>
      </>
    )
  }
  const m = demo.metrics
  const flag = (v) => (v >= demo.threshold ? 'bg-teal' : 'bg-brand')
  const lbl = (v) => t(v >= demo.threshold ? 'above' : 'below')
  return (
    <>
      <WelcomeSection />
      <p className="text-xs text-slate-500 dark:text-slate-400">{t('demoNote')}</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard title={t('balance')} value={fmtMoney(demo.initialBalance)} description={t('balanceDesc')} icon={Wallet} tone="brand" badge="bg-teal" />
        <StatCard title={t('monthIncome')} value={fmtMoney(m.monthIncome)} description={t('monthIncomeDesc')} icon={TrendingUp} tone="teal" badge="bg-teal" />
        <StatCard title={t('monthExpenses')} value={fmtMoney(m.monthExpenses)} description={t('monthExpensesDesc')} icon={TrendingDown} tone="rose" badge="bg-rose" />
        <StatCard title={t('f7')} value={fmtMoney(m.forecast7)} description={lbl(m.forecast7)} icon={CalendarCheck} tone="teal" badge={flag(m.forecast7)} />
        <StatCard title={t('f30')} value={fmtMoney(m.forecast30)} description={lbl(m.forecast30)} icon={CalendarRange} tone="brand" badge={flag(m.forecast30)} />
        <StatCard title={t('activeAlerts')} value={demo.alerts.length || t('noAlerts')} description={t('alertsDesc')} icon={BellRing} tone="brand" badge={demo.alerts.length ? 'bg-brand' : 'bg-teal'} />
      </div>
      <ForecastChart rows={demo.rows} threshold={demo.threshold} />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3"><Panel title={t('alertsTitle')}><div className="space-y-3">{demo.alerts.map((a) => <AlertCard key={a.id} alert={a} />)}</div></Panel></div>
        <div className="space-y-6 lg:col-span-2">
          <Panel title={t('eventsTitle')}><UpcomingEvents events={demo.events} /></Panel>
          <AssistantInsight text={demo.explanation} />
        </div>
      </div>
    </>
  )
}
