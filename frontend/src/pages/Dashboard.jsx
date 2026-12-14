import { Link } from 'react-router-dom'
import { Wallet, TrendingUp, CalendarClock } from 'lucide-react'
import { useApp } from '../hooks/AppContext'
import WelcomeSection from '../components/dashboard/WelcomeSection'
import OnboardingCard from '../components/dashboard/OnboardingCard'
import StatCard from '../components/dashboard/StatCard'
import ForecastChart from '../components/dashboard/ForecastChart'
import AlertCard from '../components/dashboard/AlertCard'
import UpcomingEvents from '../components/dashboard/UpcomingEvents'
import AssistantInsight from '../components/dashboard/AssistantInsight'

const Panel = ({ title, action, children }) => (
  <section className="rounded-2xl border border-teal-soft/50 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#211D26]">
    <div className="mb-3 flex items-center justify-between gap-2"><h3 className="font-semibold">{title}</h3>{action}</div>
    {children}
  </section>
)

export default function Dashboard() {
  const { t, tl, fmtMoney, fmtDate, demo } = useApp()
  if (!demo) return (<><WelcomeSection /><OnboardingCard /></>)

  const next = demo.events[0]
  // Trend is measured inside the forecast itself (today vs +7 days) so it stays consistent.
  const start = demo.rows.find((r) => r.actual != null && r.forecast != null)?.forecast ?? demo.initialBalance
  const delta = demo.metrics.forecast7 - start
  const seeAll = <Link to="/future-events" className="text-sm font-medium text-brand-dark hover:underline dark:text-teal-soft">{t('seeAll')}</Link>

  return (
    <>
      <WelcomeSection />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title={t('balance')} value={fmtMoney(demo.initialBalance)} description={t('balanceDesc')} icon={Wallet} />
        <StatCard title={t('next7')} value={fmtMoney(demo.metrics.forecast7)} trend={delta >= 0 ? 'up' : 'down'} description={`${delta >= 0 ? '+' : '−'}${fmtMoney(Math.abs(delta))} ${t('vsToday')}`} icon={TrendingUp} />
        <StatCard title={t('nextDue')} value={next ? fmtDate(next.date) : '—'} tone="rose" icon={CalendarClock}
          description={next ? `${tl(next.label)} · ${next.type === 'income' ? '+' : '−'}${fmtMoney(next.amount)}` : t('noEvents')} />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <ForecastChart rows={demo.rows} threshold={demo.threshold} />
          <AssistantInsight text={demo.explanation} />
        </div>
        <div className="min-w-0 space-y-6">
          <Panel title={t('eventsTitle')} action={seeAll}><UpcomingEvents events={demo.events.slice(0, 4)} /></Panel>
          {demo.alerts.length > 0 && <Panel title={t('watchTitle')}><div className="space-y-3">{demo.alerts.map((a) => <AlertCard key={a.id} alert={a} />)}</div></Panel>}
        </div>
      </div>
    </>
  )
}
