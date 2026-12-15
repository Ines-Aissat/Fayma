import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Pencil, Trash2, Clock, Repeat, Undo2, RotateCcw, ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { useApp } from '../hooks/AppContext'
import { useData } from '../hooks/DataContext'
import EntryForm from '../components/ui/EntryForm'
import DelayModal from '../components/events/DelayModal'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import DemoBanner from '../components/ui/DemoBanner'
import AccountSelect from '../components/ui/AccountSelect'
import CategorySelect from '../components/ui/CategorySelect'
import { useOpenNew } from '../hooks/useOpenNew'
import { inputCls, primaryBtn, ghostBtn, iconBtn, card } from '../components/ui/Field'
import { effectiveDate, addDaysISO } from '../utils/finance'
import { expandRecurringEvents } from '../utils/recurrence'

export default function FutureEvents() {
  const { t, tl, fmtMoney, fmtDate, today, loading, loadDemo } = useApp()
  const { events, activeAccounts, accountName, addEvent, updateEvent, deleteEvent, simulateDelay, clearDelay } = useData()
  const blank = { type: '', accountId: '', category: '', from: '', to: '', delay: '' }
  const [f, setF] = useState(blank)
  const openNew = useOpenNew()
  const [form, setForm] = useState(openNew ? 'new' : null)
  const [del, setDel] = useState(null)
  const [delay, setDelay] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e })

  const rows = useMemo(() => events.filter((e) => {
    // with a date range, a recurring event matches if ANY of its occurrences falls inside it
    const inRange = (x) => (!f.from && !f.to) || expandRecurringEvents([x], f.from || '1970-01-01', f.to || '2100-12-31').length > 0
    return (!f.type || e.type === f.type) && (!f.accountId || e.accountId === f.accountId) && (!f.category || e.category === f.category)
      && inRange(e) && (!f.delay || (f.delay === 'yes') === !!e.delayed)
  }).sort((a, b) => effectiveDate(a).localeCompare(effectiveDate(b))), [events, f])

  if (!activeAccounts.length) return (
    <div className="space-y-4"><DemoBanner />
      <div className={`${card} space-y-4 p-10 text-center`}><p>{t('needAccount')}</p>
        <div className="flex justify-center gap-3"><Link to="/accounts" className={primaryBtn}>{t('createAccount')}</Link><button className={ghostBtn} onClick={loadDemo} disabled={loading}>{loading ? t('loading') : t('loadDemo')}</button></div></div></div>
  )
  const th = 'px-3 py-2.5 text-start text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400'
  const long = { day: 'numeric', month: 'short', year: 'numeric' }
  return (
    <div className="space-y-5">
      <DemoBanner />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">{rows.length} {t('results')}</p>
        <button className={primaryBtn} onClick={() => setForm('new')}><Plus className="h-4 w-4" />{t('addEvent')}</button>
      </div>
      <div className={`${card} grid gap-3 sm:grid-cols-2 lg:grid-cols-4`}>
        <select className={inputCls} aria-label={t('type')} value={f.type} onChange={set('type')}><option value="">{t('allTypes')}</option><option value="income">{t('expectedIncome')}</option><option value="expense">{t('plannedExpense')}</option></select>
        <AccountSelect all allLabel={t('allAccounts')} value={f.accountId} onChange={set('accountId')} />
        <CategorySelect all value={f.category} onChange={set('category')} />
        <select className={inputCls} aria-label={t('status')} value={f.delay} onChange={set('delay')}><option value="">{t('allStatuses')}</option><option value="yes">{t('onlyDelayed')}</option><option value="no">{t('notDelayed')}</option></select>
        <input type="date" className={inputCls} aria-label={t('dateFrom')} value={f.from} onChange={set('from')} />
        <input type="date" className={inputCls} aria-label={t('dateTo')} value={f.to} onChange={set('to')} />
        <button className={`${ghostBtn} lg:col-start-4`} onClick={() => setF(blank)}><RotateCcw className="h-4 w-4" />{t('resetFilters')}</button>
      </div>
      <div className={`${card} overflow-x-auto`}>
        {!rows.length ? <p className="py-8 text-center text-slate-500">{events.length ? t('noResults') : t('noEvents')}</p> : (
          <table className="w-full min-w-[820px] text-sm">
            <thead><tr className="border-b border-rose-soft/40 dark:border-white/10"><th className={th}>{t('description')}</th><th className={th}>{t('type')}</th><th className={th}>{t('category')}</th><th className={th}>{t('expectedDate')}</th><th className={th}>{t('account')}</th><th className={th}>{t('status')}</th><th className={`${th} text-end`}>{t('amount')}</th><th className={th}><span className="sr-only">{t('actions')}</span></th></tr></thead>
            <tbody>{rows.map((e) => {
              const inc = e.type === 'income', Icon = inc ? ArrowDownLeft : ArrowUpRight
              const rec = e.recurrence && e.recurrence !== 'none'
              const next = rec ? expandRecurringEvents([e], today, addDaysISO(today, 800))[0]?.date : null
              return (
                <tr key={e.id} className="border-b border-rose-soft/20 hover:bg-rose-soft/10 dark:border-white/5 dark:hover:bg-white/5">
                  <td className="px-3 py-3"><p className="font-medium">{tl(e.label)}</p>{e.notes && <p className="text-xs text-slate-500">{e.notes}</p>}</td>
                  <td className="px-3 py-3"><span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${inc ? 'bg-teal-soft/60 text-teal-900 dark:bg-teal/25 dark:text-teal-soft' : 'bg-rose-soft/50 text-[#9c2a4c] dark:bg-berry/25 dark:text-rose-soft'}`}><Icon className="h-3.5 w-3.5" aria-hidden />{t(inc ? 'expectedIncome' : 'plannedExpense')}</span></td>
                  <td className="px-3 py-3"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-white/10 dark:text-slate-200">{t('cat_' + e.category)}</span></td>
                  <td className="px-3 py-3 whitespace-nowrap">{e.delayed ? <><span className="block text-xs text-slate-400 line-through">{fmtDate(e.date, long)}</span><span className="font-semibold text-berry">{fmtDate(e.simulatedDate, long)}</span></> : fmtDate(e.date, long)}
                    {rec && <span className="mt-1 flex items-center gap-1 text-xs font-medium text-teal-dark dark:text-teal-soft"><Repeat className="h-3.5 w-3.5" aria-hidden />{t('rec_' + e.recurrence)}{e.end_date && ` · ${t('until')} ${fmtDate(e.end_date, long)}`}</span>}
                    {rec && next && <span className="block text-xs text-slate-500 dark:text-slate-400">{t('nextOccurrence')} : {fmtDate(next, long)}</span>}</td>
                  <td className="px-3 py-3">{accountName(e.accountId)}</td>
                  <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${e.delayed ? 'bg-amber-100 text-amber-800 dark:bg-amber-400/20 dark:text-amber-200' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'}`}>{e.delayed ? `${t('delayed')} +${e.delayDays}` : t('planned')}</span></td>
                  <td className={`px-3 py-3 text-end font-bold tabular-nums whitespace-nowrap ${inc ? 'text-teal-dark dark:text-teal-soft' : 'text-berry'}`}>{inc ? '+' : '−'}{fmtMoney(e.amount)}</td>
                  <td className="px-3 py-3 whitespace-nowrap text-end">
                    {inc && !rec && <button className={iconBtn} onClick={() => setDelay(e)} aria-label={`${t('simulateDelay')} ${tl(e.label)}`} title={t('simulateDelay')}><Clock className="h-4 w-4" /></button>}
                    {e.delayed && <button className={iconBtn} onClick={() => clearDelay(e.id)} aria-label={`${t('resetDelay')} ${tl(e.label)}`} title={t('resetDelay')}><Undo2 className="h-4 w-4" /></button>}
                    <button className={iconBtn} onClick={() => setForm(e)} aria-label={`${t('edit')} ${tl(e.label)}`}><Pencil className="h-4 w-4" /></button>
                    <button className={iconBtn} onClick={() => setDel(e)} aria-label={`${t('delete')} ${tl(e.label)}`}><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>)
            })}</tbody>
          </table>)}
      </div>
      {form && <EntryForm kind="event" item={form === 'new' ? null : form} onClose={() => setForm(null)} onSave={form === 'new' ? addEvent : updateEvent} />}
      {delay && <DelayModal event={delay} onApply={simulateDelay} onClose={() => setDelay(null)} />}
      {del && <ConfirmDialog title={t('confirmDeleteTitle')} message={`${t('confirmDeleteEvent')} (${tl(del.label)})`} confirmLabel={t('delete')} onCancel={() => setDel(null)} onConfirm={() => { deleteEvent(del.id); setDel(null) }} />}
    </div>
  )
}
