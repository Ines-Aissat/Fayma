// Reusable KPI card. tone: brand | teal | rose | critical
const tones = {
  teal: 'bg-teal-soft/60 text-teal dark:bg-teal/20 dark:text-teal-soft',
  brand: 'bg-rose-soft/50 text-brand dark:bg-brand/20 dark:text-rose-soft',
  rose: 'bg-rose-soft/40 text-rose dark:bg-rose/20 dark:text-rose-soft',
}
export default function StatCard({ title, value, description, icon: Icon, tone = 'brand', badge }) {
  return (
    <div className="rounded-3xl border border-rose-soft/40 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-[#211D26]">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}><Icon className="h-5 w-5" aria-hidden /></span>
      </div>
      <p className="mt-3 text-2xl font-bold tabular-nums">{value}</p>
      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        {badge && <span className={`h-2 w-2 rounded-full ${badge}`} aria-hidden />}{description}
      </p>
    </div>
  )
}
