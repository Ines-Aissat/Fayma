import { useEffect, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Pencil, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'
import { useData } from '../../hooks/DataContext'
import { iconBtn, ghostBtn } from '../ui/Field'

const PAGE_SIZES = [20, 50, 100]

// Reusable transactions table with client-side pagination (20 rows by default).
export default function TxTable({ rows, onEdit, onDelete }) {
  const { t, tl, fmtMoney, fmtDate } = useApp()
  const { account } = useData()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  // Revenir à la page 1 dès que les filtres, le tri ou le nombre de lignes changent
  useEffect(() => {
    setPage(1)
  }, [rows, pageSize])

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const start = (currentPage - 1) * pageSize
  const visibleRows = rows.slice(start, start + pageSize)
  const accLabel = account?.name || account?.label || account?.id || 'ACC-0001'

  const th = 'px-3 py-2.5 text-start text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400'

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-rose-soft/40 dark:border-white/10">
              <th className={th}>{t('colId')}</th>
              <th className={th}>{t('description')}</th>
              <th className={th}>{t('type')}</th>
              <th className={th}>{t('category')}</th>
              <th className={th}>{t('date')}</th>
              <th className={th}>{t('account')}</th>
              <th className={`${th} text-end`}>{t('amount')}</th>
              {onEdit && <th className={th}><span className="sr-only">{t('actions')}</span></th>}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((r) => {
              const inc = r.type === 'income', Icon = inc ? ArrowDownLeft : ArrowUpRight
              return (
                <tr key={r.id} className="border-b border-rose-soft/20 transition hover:bg-rose-soft/10 dark:border-white/5 dark:hover:bg-white/5">
                  <td className="px-3 py-3 text-xs text-slate-500">{r.id}</td>
                  <td className="px-3 py-3">
                    <p className="font-medium">{tl(r.label)}</p>
                    {r.notes && <p className="text-xs text-slate-500 dark:text-slate-400">{r.notes}</p>}
                  </td>
                  <td className="px-3 py-3">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${inc ? 'bg-teal-soft/60 text-teal-900 dark:bg-teal/25 dark:text-teal-soft' : 'bg-rose-soft/50 text-[#9c2a4c] dark:bg-berry/25 dark:text-rose-soft'}`}>
                      <Icon className="h-3.5 w-3.5" aria-hidden />
                      {t(inc ? 'incoming' : 'outgoing')}
                    </span>
                  </td>
                  <td className="px-3 py-3">{t('cat_' + r.category)}</td>
                  <td className="px-3 py-3 whitespace-nowrap">{fmtDate(r.date, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                  <td className="px-3 py-3">{tl(accLabel)}</td>
                  <td className={`px-3 py-3 text-end font-bold tabular-nums whitespace-nowrap ${inc ? 'text-teal-dark dark:text-teal-soft' : 'text-berry'}`}>
                    {inc ? '+' : '−'}{fmtMoney(r.amount)}
                  </td>
                  {onEdit && (
                    <td className="px-3 py-3 whitespace-nowrap text-end">
                      <button className={iconBtn} onClick={() => onEdit(r)} aria-label={`${t('edit')} ${r.id}`}><Pencil className="h-4 w-4" /></button>
                      <button className={iconBtn} onClick={() => onDelete(r)} aria-label={`${t('delete')} ${r.id}`}><Trash2 className="h-4 w-4" /></button>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Barre de pagination */}
      {rows.length > 20 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rose-soft/30 pt-3 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>{start + 1}–{Math.min(start + pageSize, rows.length)} / {rows.length}</span>
            <select
              aria-label="Lignes par page"
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="rounded-lg border border-rose-soft/50 bg-white px-2 py-1 text-xs font-medium text-slate-700 dark:border-white/15 dark:bg-[#211D26] dark:text-slate-200"
            >
              {PAGE_SIZES.map((n) => (
                <option key={n} value={n}>{n} / page</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className={`${ghostBtn} !px-2.5 !py-1.5 text-xs`}
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Page précédente"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              className={`${ghostBtn} !px-2.5 !py-1.5 text-xs`}
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Page suivante"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}