import { ArrowUpRight, ArrowDownRight } from 'lucide-react'

// Compact summary card. tone: teal | brand | rose. trend: 'up' | 'down' (optional).
const tones = {
  teal: 'bg-teal-soft/60 text-brand-dark dark:bg-brand/20 dark:text-teal-soft',
  rose: 'bg-rose-soft/40 text-berry dark:bg-berry/20 dark:text-rose-soft',
}
tones.brand = tones.teal

export default function StatCard({ title, value, description, icon: Icon, tone = 'teal', badge, trend }) {
  const TrendIcon = trend === 'down' ? ArrowDownRight : ArrowUpRight
  return (
    <div className="min-w-0 rounded-2xl border border-teal-soft/50 bg-white p-4 shadow-sm transition hover:shadow-md dark:border-white/10 dark:bg-[#211D26] sm:p-5">
      <div className="flex items-center gap-3">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}><Icon className="h-[18px] w-[18px]" aria-hidden /></span>
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
      </div>
      <p className="mt-3 truncate text-xl font-semibold tabular-nums sm:text-2xl">{value}</p>
      <p className={`mt-1 flex items-center gap-1.5 text-xs ${trend === 'down' ? 'text-berry' : trend === 'up' ? 'text-brand-dark dark:text-teal-soft' : 'text-slate-500 dark:text-slate-400'}`}>
        {trend && <TrendIcon className="h-4 w-4 shrink-0" aria-hidden />}
        {badge && <span className={`h-2 w-2 shrink-0 rounded-full ${badge}`} aria-hidden />}
        <span className="truncate">{description}</span>
      </p>
    </div>
  )
}
