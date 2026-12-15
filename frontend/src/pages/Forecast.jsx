import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Wallet, TrendingDown, ShieldAlert, RefreshCw, Loader2, AlertTriangle, CheckCircle2, Wifi, FlaskConical, Clock, Info, ArrowUpRight, ArrowDownRight, Plus, Trash2 } from 'lucide-react'
import { useApp } from '../hooks/AppContext'
import { useData } from '../hooks/DataContext'
import { useForecast } from '../hooks/useForecast'
import ForecastChart from '../components/dashboard/ForecastChart'
import StatCard from '../components/dashboard/StatCard'
import { card, primaryBtn, ghostBtn, inputCls, iconBtn } from '../components/ui/Field'
import { MIN_HISTORY_DAYS } from '../utils/forecast'
import { addDaysISO } from '../utils/finance'

const fill = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '')
const D = { day: 'numeric', month: 'short', timeZone: 'UTC' }
const DLONG = { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }
const daysDiff = (fromISO, toISO) => Math.max(0, Math.round((Date.parse(toISO + 'T00:00:00Z') - Date.parse(fromISO + 'T00:00:00Z')) / 86400000))

const Chip = ({ className, icon: Icon, children, ...rest }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${className}`} {...rest}><Icon className="h-3.5 w-3.5" aria-hidden />{children}</span>
)

// Amber notice used for warnings and for the "API unreachable" fallback.
const Notice = ({ children, action }) => (
  <div role="status" className="flex flex-wrap items-start gap-3 rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-100">
    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden /><div className="min-w-0 flex-1 space-y-1">{children}</div>{action}
  </div>
)

export default function Forecast() {
  const { t, tl, fmtMoney, fmtDate, loading: demoLoading, loadDemo } = useApp()
  const { demoLoaded, events, activeAccounts, addEvent, updateEvent, deleteEvent, simulateDelay, clearDelay } = useData()
  const fc = useForecast(30)
  const { result, payload, mode } = fc

  const [clientLabel, setClientLabel] = useState('')
  const [clientAmount, setClientAmount] = useState('')
  const [expectedDate, setExpectedDate] = useState('')
  const [lateDate, setLateDate] = useState('')

  const horizonToggle = (
    <div role="group" aria-label={t('horizon')} className="flex rounded-xl bg-rose-soft/25 p-0.5 dark:bg-white/5">
      {[7, 30].map((h) => (
        <button key={h} onClick={() => fc.setHorizon(h)} aria-pressed={fc.horizon === h}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${fc.horizon === h ? 'bg-brand text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}>{t(h === 7 ? 'days7' : 'days30')}</button>
      ))}
    </div>
  )
  const controls = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {mode === 'live' && <Chip icon={Wifi} className="bg-teal-soft/60 text-teal-dark dark:bg-teal/20 dark:text-teal-soft" title={t('liveApiHint')} role="status">{t('liveApi')}</Chip>}
        {mode === 'demo' && <Chip icon={FlaskConical} className="bg-amber-100 text-amber-800 dark:bg-amber-400/20 dark:text-amber-200" title={t('modeDemoHint')} role="status">{t('modeDemo')}</Chip>}
        {demoLoaded && <Chip icon={Info} className="bg-rose-soft/40 text-[#8f2646] dark:bg-berry/20 dark:text-rose-soft">{t('syntheticData')}</Chip>}
        {fc.loading && result && <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400" role="status"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />{t('refreshing')}</span>}
      </div>
      <div className="flex items-center gap-2">
        {horizonToggle}
        <button className={ghostBtn} onClick={fc.refresh} disabled={fc.loading || fc.status === 'empty'}>
          <RefreshCw className={`h-4 w-4 ${fc.loading ? 'animate-spin' : ''}`} aria-hidden />{t('refresh')}
        </button>
      </div>
    </div>
  )

  // --- Nothing to forecast yet -------------------------------------------------------------------
  if (fc.status === 'empty') return (
    <div className="space-y-5">
      {controls}
      <div className={`${card} space-y-4 p-10 text-center`}>
        <h2 className="text-lg font-semibold">{t('emptyTitle')}</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t('fcEmptyText')}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button className={primaryBtn} onClick={loadDemo} disabled={demoLoading}>{demoLoading ? t('loading') : t('loadDemo')}</button>
          <Link to="/transactions" className={ghostBtn}>{t('transactions')}</Link>
        </div>
      </div>
    </div>
  )
  if (!result) return (
    <div className="space-y-5">
      {controls}
      <div className={`${card} flex items-center justify-center gap-3 p-16 text-slate-500`} role="status"><Loader2 className="h-5 w-5 animate-spin" aria-hidden />{t('fcComputing')}</div>
    </div>
  )

  // --- Derived values ----------------------------------------------------------------------------
  const lowDay = result.daily.find((d) => d.balance === result.minimumBalance) || result.daily[0]
  const delta = result.finalBalance - result.initialBalance
  const shortfall = Math.max(0, result.minThreshold - result.minimumBalance)
  const below = result.minimumBalance < result.minThreshold
  const reason = fc.fallback?.reason
  const alertMsg = (a) => fill(t('alertMsg_' + (a.type || result.alertType)), { date: a.date ? fmtDate(a.date, { day: 'numeric', month: 'long', timeZone: 'UTC' }) : '' })

  // One-off customer payments (this re-triggers POST /api/forecast on any change).
  const activeIds = new Set(activeAccounts.map((a) => a.id))
  const start = result.daily[0].date, end = result.daily[result.daily.length - 1].date
  const delayable = events.filter((e) => e.type === 'income' && (!e.recurrence || e.recurrence === 'none') && (!e.accountId || activeIds.has(e.accountId)))
    .sort((a, b) => a.date.localeCompare(b.date))
  const delayedSent = payload.planned_events.filter((e) => e.delay_days > 0)

  const handleAddClientPayment = (ev) => {
    ev.preventDefault()
    const amount = Number(clientAmount)
    const baseDate = expectedDate || start
    if (!(amount > 0) || !baseDate) return
    const delayDays = lateDate && lateDate > baseDate ? daysDiff(baseDate, lateDate) : 0
    addEvent({
      label: clientLabel.trim() || 'Règlement client',
      type: 'income',
      amount,
      date: baseDate,
      category: 'credit_client',
      accountId: activeAccounts[0]?.id || '',
      recurrence: 'none',
      end_date: null,
      delayed: delayDays > 0,
      delayDays,
      simulatedDate: delayDays > 0 ? lateDate : null,
    })
    setClientLabel('')
    setClientAmount('')
    setExpectedDate('')
    setLateDate('')
  }

  const handleLateDateChange = (e, newDate) => {
    if (!newDate || newDate <= e.date) clearDelay(e.id)
    else simulateDelay(e.id, daysDiff(e.date, newDate))
  }

  const level = mode === 'demo' || fc.historyDays < MIN_HISTORY_DAYS ? 'limited' : fc.historyDays < 84 ? 'fair' : 'good'
  const levelCls = { limited: 'bg-amber-100 text-amber-800 dark:bg-amber-400/20 dark:text-amber-200', fair: 'bg-rose-soft/40 text-[#8f2646] dark:bg-berry/20 dark:text-rose-soft', good: 'bg-teal-soft/60 text-teal-dark dark:bg-teal/20 dark:text-teal-soft' }[level]
  const th = 'sticky top-0 z-10 bg-white px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-[#211D26] dark:text-slate-400'
  const signedMoney = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmtMoney(Math.abs(v))}`

  return (
    <div className="space-y-6">
      {controls}

      {/* Warnings (history, dropped rows...) and API fallback */}
      {fc.warnings.map((w) => (
        <Notice key={w.code}>
          <p className="font-medium">{fill(t({ noHistory: 'fcWarnNoHistory', shortHistory: 'fcWarnShort', droppedRows: 'fcWarnDropped', fixedEvents: 'fcWarnEvents' }[w.code]), w)}</p>
        </Notice>
      ))}
      {mode === 'demo' && reason && reason !== 'shortHistory' && (
        <Notice action={<button className={ghostBtn} onClick={fc.refresh} disabled={fc.loading}><RefreshCw className="h-4 w-4" aria-hidden />{t('fcRetry')}</button>}>
          <p className="font-medium">{t({ unreachable: 'fcFallUnreachable', server: 'fcFallServer', invalid: 'fcFallInvalid' }[reason] || 'fcFallUnreachable')}</p>
          {fc.fallback.detail && <p className="break-words text-xs opacity-80">{t('fcDetail')} : {fc.fallback.status ? `HTTP ${fc.fallback.status} · ` : ''}{fc.fallback.detail}</p>}
        </Notice>
      )}

      <div className={`space-y-6 transition-opacity ${fc.loading ? 'opacity-60' : ''}`} aria-busy={fc.loading}>
        {/* Summary cards: final_balance, minimum_balance, min_threshold */}
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard title={t('fcFinal')} value={fmtMoney(result.finalBalance)} icon={Wallet} trend={delta >= 0 ? 'up' : 'down'}
            description={`${signedMoney(delta)} · ${fill(t('fcFinalDesc'), { n: result.horizon })}`} />
          <StatCard title={t('fcMin')} value={fmtMoney(result.minimumBalance)} icon={TrendingDown} tone={below ? 'rose' : 'teal'}
            description={fill(t('fcMinDesc'), { date: fmtDate(lowDay.date, D) })} />
          <StatCard title={t('fcThreshold')} value={fmtMoney(result.minThreshold)} icon={ShieldAlert} tone="rose" description={t('fcThresholdDesc')} />
        </div>

        {/* Alerts returned by the backend (alert_type + alerts) */}
        <section className={card} aria-labelledby="fc-alerts">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 id="fc-alerts" className="font-semibold">{t('fcAlertsTitle')}</h3>
            <Chip icon={result.alertType === 'none' ? CheckCircle2 : AlertTriangle}
              className={result.alertType === 'none' ? 'bg-teal-soft/60 text-teal-dark dark:bg-teal/20 dark:text-teal-soft' : result.alertType === 'immediate' ? 'bg-berry text-white' : 'bg-rose-soft/50 text-[#8f2646] dark:bg-berry/25 dark:text-rose-soft'}>
              {t('alertType_' + result.alertType)}
            </Chip>
          </div>
          {result.alertType === 'none' ? (
            <p className="flex items-start gap-2.5 rounded-2xl bg-teal-soft/40 p-3.5 text-sm dark:bg-teal/15"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal" aria-hidden />{t('alertMsg_none')}</p>
          ) : (
            <div className="space-y-3">
              {(result.alerts.length ? result.alerts : [{ type: result.alertType, date: null }]).map((a, i) => (
                <article key={i} className="rounded-2xl bg-rose-soft/30 p-3.5 dark:bg-berry/15" title={a.message || undefined}>
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-berry" aria-hidden />
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-medium">{alertMsg(a)}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{t('minThreshold')} {fmtMoney(result.minThreshold)} · {t('fcMin')} {fmtMoney(result.minimumBalance)}{shortfall > 0 && ` · ${t('fcShortfall')} ${fmtMoney(shortfall)}`}</p>
                      <Link to="/future-events" className="inline-block pt-1 text-xs font-semibold text-teal-dark underline dark:text-teal-soft">{t('checkEvents')}</Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Late customer payment scenario: add client payment + pick amount & payment date */}
        <section className={card} aria-labelledby="fc-delay">
          <h3 id="fc-delay" className="flex items-center gap-2 font-semibold"><Clock className="h-5 w-5 text-brand" aria-hidden />{t('fcDelayTitle')}</h3>
          <p className="mb-3 mt-1 text-xs text-slate-500 dark:text-slate-400">{t('fcDelayHint')}</p>

          <form onSubmit={handleAddClientPayment} className="mb-4 grid gap-3 rounded-2xl bg-rose-soft/20 p-3.5 dark:bg-white/5 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">Client / Libellé</label>
              <input type="text" className={inputCls} placeholder="Ex: Facture Client" value={clientLabel} onChange={(ev) => setClientLabel(ev.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">Montant (DZD) *</label>
              <input type="number" min="1" step="any" required className={inputCls} placeholder="150000" value={clientAmount} onChange={(ev) => setClientAmount(ev.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">Date prévue *</label>
              <input type="date" required className={inputCls} value={expectedDate || start}
                onChange={(ev) => { setExpectedDate(ev.target.value); if (lateDate && lateDate <= ev.target.value) setLateDate('') }} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">Nouvelle date (retard)</label>
              <input type="date" className={inputCls} min={addDaysISO(expectedDate || start, 1)} value={lateDate} onChange={(ev) => setLateDate(ev.target.value)} />
            </div>
            <div className="flex items-end">
              <button type="submit" className={`${primaryBtn} w-full justify-center`}><Plus className="h-4 w-4" aria-hidden />Ajouter</button>
            </div>
          </form>

          {!delayable.length ? <p className="rounded-2xl bg-rose-soft/20 p-3 text-sm text-slate-600 dark:bg-white/5 dark:text-slate-300">{t('fcDelayNone')}</p> : (
            <ul className="divide-y divide-rose-soft/30 dark:divide-white/10">
              {delayable.map((e) => {
                const effective = e.delayed && e.simulatedDate ? e.simulatedDate : e.date
                const inWindow = effective >= start && effective <= end
                return (
                  <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                    <div className="min-w-[160px] flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium">{tl(e.label)}</p>
                        {!inWindow && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-400/20 dark:text-amber-200">{fmtDate(effective, D)}</span>}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t('fcDelayOriginal')} {fmtDate(e.date, D)}{e.delayed && <> · <span className="font-semibold text-berry">{t('fcDelayNew')} {fmtDate(e.simulatedDate, D)} (+{e.delayDays} {t('daysUnit')})</span></>}
                      </p>
                    </div>
                    <div className="w-32">
                      <input type="number" min="1" step="any" aria-label={`Montant — ${tl(e.label)}`}
                        className={`${inputCls} text-end font-bold tabular-nums text-teal-dark dark:text-teal-soft`}
                        value={e.amount} onChange={(ev) => { const v = Number(ev.target.value); if (v > 0) updateEvent({ ...e, amount: v }) }} />
                    </div>
                    <input type="date" aria-label={`Date — ${tl(e.label)}`} className={`${inputCls} !w-auto`} min={e.date}
                      value={effective} onChange={(ev) => handleLateDateChange(e, ev.target.value)} />
                    <button role="switch" aria-checked={!!e.delayed} aria-label={`${t('simulateDelay')} — ${tl(e.label)}`} onClick={() => (e.delayed ? clearDelay(e.id) : simulateDelay(e.id, 7))}
                      className={`relative h-6 w-11 shrink-0 rounded-full transition ${e.delayed ? 'bg-brand' : 'bg-slate-300 dark:bg-white/20'}`}>
                      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${e.delayed ? 'start-[1.375rem]' : 'start-0.5'}`} />
                    </button>
                    <button type="button" className={iconBtn} onClick={() => deleteEvent(e.id)} aria-label={`${t('delete')} ${tl(e.label)}`}><Trash2 className="h-4 w-4" /></button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <ForecastChart rows={fc.chartRows} threshold={result.minThreshold} horizon={result.horizon} showToggle={false} />

        {/* Assumptions & reliability */}
        <section className={card} aria-labelledby="fc-hyp">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 id="fc-hyp" className="text-lg font-semibold">{t('hypTitle')}</h3>
            <span className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">{t('hypReliability')}<span className={`rounded-full px-2.5 py-1 font-semibold ${levelCls}`}>{t('rel_' + level)}</span></span>
          </div>
          <dl className="grid gap-4 text-sm md:grid-cols-3">
            <div className="space-y-1"><dt className="font-semibold">{t('hypThreshold')}</dt><dd className="text-slate-600 dark:text-slate-300">{fill(t('hypThresholdText'), { amount: fmtMoney(result.minThreshold) })}</dd></div>
            <div className="space-y-1"><dt className="font-semibold">{t('hypModel')}</dt>
              <dd className="text-slate-600 dark:text-slate-300">{result.modelUsed ? fill(t('hypModelLive'), { model: result.modelUsed }) : t('hypModelLocal')}</dd></div>
            <div className="space-y-1"><dt className="font-semibold">{t('hypUncertainty')}</dt><dd className="text-slate-600 dark:text-slate-300">{t(result.hasBand ? 'hypBandShown' : 'hypBandNone')}</dd></div>
          </dl>
          <div className="mt-4 rounded-2xl bg-rose-soft/20 p-4 dark:bg-white/5">
            <h4 className="mb-2 text-sm font-semibold">{t('hypAssumptions')}</h4>
            <ul className="list-disc space-y-1 ps-5 text-sm text-slate-600 dark:text-slate-300">
              <li>{fill(t('hypHistory'), { days: fc.historyDays })}</li>
              <li>{fill(t('hypStart'), { amount: fmtMoney(payload.initial_balance) })}</li>
              <li>{fill(t('hypHorizon'), { n: result.horizon })}</li>
              <li>{fill(t('hypEvents'), { count: payload.planned_events.length })}</li>
              <li>{delayedSent.length ? fill(t('hypDelays'), { count: delayedSent.length, list: delayedSent.map((e) => `${e.label} (+${e.delay_days} ${t('daysUnit')})`).join(', ') }) : t('hypNoDelays')}</li>
              {demoLoaded && <li>{t('hypSynthetic')}</li>}
            </ul>
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{t('relNote')} {t('advisory')}</p>
        </section>

        {/* Daily forecast table (daily_forecasts) */}
        <section className={card} aria-labelledby="fc-table">
          <h3 id="fc-table" className="mb-3 font-semibold">{t('fcTableTitle')}</h3>
          <div className="max-h-[28rem] overflow-auto rounded-2xl border border-rose-soft/30 dark:border-white/10">
            <table className="w-full min-w-[760px] text-sm">
              <thead><tr className="border-b border-rose-soft/40 dark:border-white/10">
                <th className={`${th} text-start`}>{t('date')}</th><th className={`${th} text-end`}>{t('colIncome')}</th><th className={`${th} text-end`}>{t('colExpense')}</th>
                <th className={`${th} text-end`}>{t('colNet')}</th><th className={`${th} text-end`}>{t('colEvents')}</th><th className={`${th} text-end`}>{t('colBalance')}</th>
                {result.hasBand && <th className={`${th} text-end`}>{t('rangeLabel')}</th>}
              </tr></thead>
              <tbody>{result.daily.map((d) => {
                const low = d.balance < result.minThreshold
                return (
                  <tr key={d.date} className={`border-b border-rose-soft/20 dark:border-white/5 ${low ? 'bg-rose-soft/25 dark:bg-berry/10' : 'hover:bg-rose-soft/10 dark:hover:bg-white/5'}`}>
                    <td className="whitespace-nowrap px-3 py-2.5 font-medium">{fmtDate(d.date, DLONG)}</td>
                    <td className="px-3 py-2.5 text-end tabular-nums">{fmtMoney(d.income)}</td>
                    <td className="px-3 py-2.5 text-end tabular-nums">{fmtMoney(d.expense)}</td>
                    <td className={`px-3 py-2.5 text-end tabular-nums ${d.net >= 0 ? 'text-teal-dark dark:text-teal-soft' : 'text-berry'}`}>
                      <span className="inline-flex items-center gap-0.5">{d.net >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" aria-hidden /> : <ArrowDownRight className="h-3.5 w-3.5" aria-hidden />}{signedMoney(d.net)}</span>
                    </td>
                    <td className="px-3 py-2.5 text-end tabular-nums text-slate-500 dark:text-slate-400">{d.eventsNet ? signedMoney(d.eventsNet) : '—'}</td>
                    <td className={`px-3 py-2.5 text-end font-semibold tabular-nums ${low ? 'text-berry' : ''}`}>{low && <span className="sr-only">{t('belowThreshold')} : </span>}{fmtMoney(d.balance)}</td>
                    {result.hasBand && <td className="whitespace-nowrap px-3 py-2.5 text-end text-xs tabular-nums text-slate-500 dark:text-slate-400">{fmtMoney(d.p10)} – {fmtMoney(d.p90)}</td>}
                  </tr>)
              })}</tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}