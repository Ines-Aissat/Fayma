import { NavLink } from 'react-router-dom'
import { LayoutDashboard, ArrowLeftRight, CalendarClock, TrendingUp, Landmark, X } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'
import logoFayma from '../../assets/fayma_logo.png'

const items = [
  { to: '/', key: 'dashboard', icon: LayoutDashboard, end: true },
  { to: '/transactions', key: 'transactions', icon: ArrowLeftRight },
  { to: '/accounts', key: 'accounts', icon: Landmark },
  { to: '/future-events', key: 'futureEvents', icon: CalendarClock },
  { to: '/forecasts', key: 'forecasts', icon: TrendingUp },
]

export default function Sidebar({ open, onClose }) {
  const { t } = useApp()
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={onClose} aria-hidden />}
        <aside className={`fixed inset-y-0 start-0 z-40 w-64 border-e border-rose-soft/40 bg-white p-5 transition-transform dark:border-white/10 dark:bg-[#1D1921] lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${open ? 'translate-x-0' : 'max-lg:ltr:-translate-x-full max-lg:rtl:translate-x-full'}`}>        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src={logoFayma}
              alt="Fayma"
              className="h-20 w-44 rounded-xl object-cover"
            />
          </div>
          <button onClick={onClose} aria-label={t('closeMenu')} className="rounded-lg p-1.5 hover:bg-rose-soft/20 lg:hidden"><X className="h-5 w-5" /></button>
        </div>
        <nav className="space-y-1.5" aria-label={t('menu')}>
          {items.map(({ to, key, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={onClose}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${isActive ? 'bg-brand text-white shadow-sm' : 'text-slate-600 hover:bg-rose-soft/25 dark:text-slate-300 dark:hover:bg-white/5'}`}>
              <Icon className="h-5 w-5" aria-hidden /> {t(key)}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  )
}
