import { Link } from 'react-router-dom'
import { Wallet, TrendingUp, CalendarClock } from 'lucide-react'
import { useApp } from '../hooks/AppContext'
import { useData } from '../hooks/DataContext'
import { useForecast } from '../hooks/useForecast'
import { expandRecurringEvents } from '../utils/recurrence'
import { addDaysISO, todayISO } from '../utils/finance'
import WelcomeSection from '../components/dashboard/WelcomeSection'
import OnboardingCard from '../components/dashboard/OnboardingCard'
import StatCard from '../components/dashboard/StatCard'
import ForecastChart from '../components/dashboard/ForecastChart'
import AlertCard from '../components/dashboard/AlertCard'
import UpcomingEvents from '../components/dashboard/UpcomingEvents'
import AssistantInsight from '../components/dashboard/AssistantInsight'

const Panel = ({ title, action, children }) => (
  <section className="rounded-2xl border border-rose-soft/50 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#211D26]">
    <div className="mb-3 flex items-center justify-between gap-2"><h3 className="font-semibold">{title}</h3>{action}</div>
    {children}
  </section>
)

export default function Dashboard() {
  const { t, tl, fmtMoney, fmtDate, demo } = useApp()
  const { activeAccounts, transactions, events, total } = useData()
  const fc = useForecast(30)

  const hasData = Boolean(demo) || activeAccounts.length > 0 || transactions.length > 0 || events.length > 0
  if (!hasData) return (<><WelcomeSection /><OnboardingCard /></>)

  const today = todayISO()
  const threshold = activeAccounts.reduce((s, a) => s + (a.minThreshold || 0), 0)

  // Upcoming events from live store (or demo fallback)
  const liveEvents = expandRecurringEvents(events, today, addDaysISO(today, 90))
    .slice(0, 6)
    .map((o) => ({ date: o.date, type: o.type, amount: o.amount, label: o.label, recurrence: o.recurrence }))
  const upcoming = liveEvents.length ? liveEvents : (demo?.events || [])
  const next = upcoming[0]

  // Live forecast metrics from useForecast (falls back to demo if no transactions exist yet)
  const result = fc.result
  const currentBalance = total
  const forecast7Val = result?.daily?.[6]?.balance ?? result?.finalBalance ?? demo?.metrics?.forecast7 ?? currentBalance
  const delta = forecast7Val - currentBalance

  const chartRows = fc.chartRows.length ? fc.chartRows : (demo?.rows || [])
  const chartThreshold = result?.minThreshold ?? threshold
  const alerts = result
    ? (result.alertType === 'none' ? [] : (result.alerts.length ? result.alerts : [{ id: 'fc-alert', type: result.alertType, date: result.daily?.[0]?.date }]))
    : (demo?.alerts || [])
  const insightText = result?.explanation || demo?.explanation || ''

  const seeAll = <Link to="/future-events" className="text-sm font-medium text-teal-dark hover:underline dark:text-teal-soft">{t('seeAll')}</Link>

  return (
    <>
      <WelcomeSection />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title={t('balance')} value={fmtMoney(currentBalance)} description={t('balanceDesc')} icon={Wallet} />
        <StatCard title={t('next7')} value={fmtMoney(forecast7Val)} trend={delta >= 0 ? 'up' : 'down'} description={`${delta >= 0 ? '+' : '−'}${fmtMoney(Math.abs(delta))} ${t('vsToday')}`} icon={TrendingUp} />
        <StatCard title={t('nextDue')} value={next ? fmtDate(next.date) : '—'} tone="rose" icon={CalendarClock}
          description={next ? `${tl(next.label)} · ${next.type === 'income' ? '+' : '−'}${fmtMoney(next.amount)}` : t('noEvents')} />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {chartRows.length > 0 && <ForecastChart rows={chartRows} threshold={chartThreshold} />}
          {insightText && <AssistantInsight text={insightText} />}
        </div>
        <div className="min-w-0 space-y-6">
          <Panel title={t('eventsTitle')} action={seeAll}><UpcomingEvents events={upcoming.slice(0, 4)} /></Panel>
          {alerts.length > 0 && <Panel title={t('watchTitle')}><div className="space-y-3">{alerts.map((a, i) => <AlertCard key={a.id || i} alert={a} />)}</div></Panel>}
        </div>
      </div>
    </>
  )
}