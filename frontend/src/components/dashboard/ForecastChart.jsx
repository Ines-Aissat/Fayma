import { useState } from 'react'
import { ResponsiveContainer, ComposedChart, Area, Line, XAxis, YAxis, Tooltip, Legend, ReferenceLine, CartesianGrid } from 'recharts'
import { useApp } from '../../hooks/AppContext'

// Reusable: pass `rows` ({date, actual, forecast, p10, p90, band}) and `threshold`. Later fed by POST /api/forecast.
function CustomTooltip({ active, payload, label }) {
  const { t, fmtMoney, fmtDate } = useApp()
  if (!active || !payload?.length) return null
  const r = payload[0].payload
  const line = (name, v, color) => v != null && <p style={{ color }}>{name}: <b>{fmtMoney(v)}</b></p>
  return (
    <div className="rounded-xl border border-teal-soft/50 bg-white p-3 text-xs shadow-lg dark:border-white/10 dark:bg-[#2A2530]">
      <p className="mb-1 font-semibold">{fmtDate(label, { day: 'numeric', month: 'long' })}</p>
      {line(t('history'), r.actual, '#64748B')}
      {line(t('predicted'), r.forecast, '#2F7F7E')}
      {r.p10 != null && r.p10 !== r.p90 && <p className="text-slate-500 dark:text-slate-400">{t('rangeLabel')} : {fmtMoney(r.p10)} – {fmtMoney(r.p90)}</p>}
    </div>
  )
}

export default function ForecastChart({ rows, threshold }) {
  const { t, fmtMoney, fmtDate, theme } = useApp()
  const [horizon, setHorizon] = useState(30)
  const dark = theme === 'dark'
  const todayIdx = rows.findIndex((r) => r.actual != null && r.forecast != null)
  const data = rows.slice(Math.max(0, todayIdx - 14), todayIdx + horizon + 1)
  const todayDate = rows[todayIdx]?.date
  return (
    <div className="rounded-3xl border border-teal-soft/40 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#211D26]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{t('chartTitle')}</h3>
        <div role="group" aria-label={t('horizon')} className="flex rounded-xl bg-rose-soft/20 p-0.5 dark:bg-white/5">
          {[7, 30].map((h) => (
            <button key={h} onClick={() => setHorizon(h)} aria-pressed={horizon === h}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${horizon === h ? 'bg-brand text-white' : 'text-slate-600 dark:text-slate-300'}`}>{t(h === 7 ? 'days7' : 'days30')}</button>
          ))}
        </div>
      </div>
      <div className="h-72 w-full sm:h-80" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={dark ? '#ffffff14' : '#A7E0E066'} />
            <XAxis dataKey="date" tickFormatter={(d) => fmtDate(d)} tick={{ fontSize: 11, fill: dark ? '#a8a3b0' : '#64748b' }} minTickGap={24} />
            <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k`} tick={{ fontSize: 11, fill: dark ? '#a8a3b0' : '#64748b' }} width={44} />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area dataKey="band" name={t('rangeLabel')} stroke="none" fill="#A7E0E0" fillOpacity={dark ? 0.3 : 0.65} connectNulls={false} isAnimationActive={false} />
            <Line dataKey="actual" name={t('history')} stroke={dark ? '#94A3B8' : '#64748B'} strokeWidth={2.5} dot={false} connectNulls={false} />
            <Line dataKey="forecast" name={t('predicted')} stroke="#4AA3A2" strokeWidth={2.5} strokeDasharray="6 4" dot={false} connectNulls={false} />
            <ReferenceLine y={threshold} stroke="#CA3C66" strokeDasharray="2 4" label={{ value: `${t('threshold')} · ${fmtMoney(threshold)}`, fontSize: 11, fill: '#CA3C66', position: 'insideTopRight' }} />
            {todayDate && <ReferenceLine x={todayDate} stroke={dark ? '#ffffff55' : '#94a3b8'} />}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-3 rounded-xl bg-teal-soft/40 p-3 text-xs text-slate-700 dark:bg-teal/15 dark:text-slate-300">{t('p10p90')}</p>
    </div>
  )
}
