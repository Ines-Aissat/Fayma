import { ArrowDownLeft, ArrowUpRight, Pencil, Trash2 } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'
import { useData } from '../../hooks/DataContext'
import { iconBtn } from '../ui/Field'

// Reusable transactions table (read-only when no handlers are passed).
export default function TxTable({ rows, onEdit, onDelete }) {
  const { t, tl, fmtMoney, fmtDate } = useApp()
  const { accountName } = useData()
  const th = 'px-3 py-2.5 text-start text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400'
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <thead><tr className="border-b border-teal-soft/40 dark:border-white/10">
          <th className={th}>{t('colId')}</th><th className={th}>{t('description')}</th><th className={th}>{t('type')}</th><th className={th}>{t('category')}</th>
          <th className={th}>{t('date')}</th><th className={th}>{t('account')}</th><th className={`${th} text-end`}>{t('amount')}</th>{onEdit && <th className={th}><span className="sr-only">{t('actions')}</span></th>}
        </tr></thead>
        <tbody>
          {rows.map((r) => {
            const inc = r.type === 'income', Icon = inc ? ArrowDownLeft : ArrowUpRight
            return (
              <tr key={r.id} className="border-b border-teal-soft/20 transition hover:bg-teal-soft/10 dark:border-white/5 dark:hover:bg-white/5">
                <td className="px-3 py-3 text-xs text-slate-500">{r.id}</td>
                <td className="px-3 py-3"><p className="font-medium">{tl(r.label)}</p>{r.notes && <p className="text-xs text-slate-500 dark:text-slate-400">{r.notes}</p>}</td>
                <td className="px-3 py-3"><span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${inc ? 'bg-teal-soft/60 text-teal-900 dark:bg-teal/25 dark:text-teal-soft' : 'bg-rose-soft/50 text-[#9c2a4c] dark:bg-berry/25 dark:text-rose-soft'}`}><Icon className="h-3.5 w-3.5" aria-hidden />{t(inc ? 'incoming' : 'outgoing')}</span></td>
                <td className="px-3 py-3">{t('cat_' + r.category)}</td>
                <td className="px-3 py-3 whitespace-nowrap">{fmtDate(r.date, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                <td className="px-3 py-3">{accountName(r.accountId)}</td>
                <td className={`px-3 py-3 text-end font-bold tabular-nums whitespace-nowrap ${inc ? 'text-brand-dark dark:text-teal-soft' : 'text-berry'}`}>{inc ? '+' : '−'}{fmtMoney(r.amount)}</td>
                {onEdit && <td className="px-3 py-3 whitespace-nowrap text-end">
                  <button className={iconBtn} onClick={() => onEdit(r)} aria-label={`${t('edit')} ${r.id}`}><Pencil className="h-4 w-4" /></button>
                  <button className={iconBtn} onClick={() => onDelete(r)} aria-label={`${t('delete')} ${r.id}`}><Trash2 className="h-4 w-4" /></button>
                </td>}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
