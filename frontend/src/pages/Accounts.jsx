import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Pencil, Trash2, Eye, Wallet, Landmark, Layers, AlertTriangle } from 'lucide-react'
import { useApp } from '../hooks/AppContext'
import { useData } from '../hooks/DataContext'
import StatCard from '../components/dashboard/StatCard'
import AccountForm from '../components/accounts/AccountForm'
import TxTable from '../components/transactions/TxTable'
import Modal from '../components/ui/Modal'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import DemoBanner from '../components/ui/DemoBanner'
import { useOpenNew } from '../hooks/useOpenNew'
import { primaryBtn, ghostBtn, iconBtn, card } from '../components/ui/Field'

export default function Accounts() {
  const { t, fmtMoney, fmtDate } = useApp()
  const { accounts, activeAccounts, transactions, events, balanceOf, total, addAccount, updateAccount, deleteAccount } = useData()
  const openNew = useOpenNew()
  const [form, setForm] = useState(openNew ? 'new' : null)
  const [del, setDel] = useState(null)
  const [detail, setDetail] = useState(null)
  const hasHistory = (id) => transactions.some((x) => x.accountId === id) || events.some((e) => e.accountId === id)
  const archived = accounts.filter((a) => a.archived)
  const icons = { cash: Wallet, bank: Landmark, other: Layers }

  return (
    <div className="space-y-5">
      <DemoBanner />
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard title={t('totalBalance')} value={fmtMoney(total)} description={t('balanceNote')} icon={Wallet} tone="brand" badge="bg-teal" />
        <StatCard title={t('accountCount')} value={activeAccounts.length} description={t('accounts')} icon={Layers} tone="teal" />
      </div>
      <div className="flex justify-end"><button className={primaryBtn} onClick={() => setForm('new')}><Plus className="h-4 w-4" />{t('newAccount')}</button></div>
      {!activeAccounts.length && <div className={`${card} p-10 text-center text-slate-500`}>{t('needAccount')}</div>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {activeAccounts.map((a) => {
          const bal = balanceOf(a), low = bal < (a.minThreshold || 0), Icon = icons[a.type] || Layers
          return (
            <article key={a.id} className={`${card} space-y-3`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-soft/60 text-brand-dark dark:bg-brand/20 dark:text-teal-soft"><Icon className="h-5 w-5" aria-hidden /></span>
                  <div><h3 className="font-semibold">{a.name}</h3><p className="text-xs text-slate-500">{t('type_' + a.type)} · {a.id}</p></div></div>
                <div className="flex"><button className={iconBtn} onClick={() => setForm(a)} aria-label={`${t('edit')} ${a.name}`}><Pencil className="h-4 w-4" /></button><button className={iconBtn} onClick={() => setDel(a)} aria-label={`${t('delete')} ${a.name}`}><Trash2 className="h-4 w-4" /></button></div>
              </div>
              <p className="text-xs text-slate-500">{t('currentBalance')}</p>
              <p className={`text-2xl font-bold tabular-nums ${low ? 'text-berry' : ''}`}>{fmtMoney(bal)}</p>
              {low && <p className="flex items-center gap-1.5 text-xs font-semibold text-berry"><AlertTriangle className="h-4 w-4" aria-hidden />{t('belowThreshold')}</p>}
              <dl className="grid grid-cols-2 gap-2 text-xs text-slate-500 dark:text-slate-400">
                <div><dt>{t('initialBalance')}</dt><dd className="font-semibold text-slate-700 dark:text-slate-200">{fmtMoney(a.initialBalance)}</dd></div>
                <div><dt>{t('alertThreshold')}</dt><dd className="font-semibold text-slate-700 dark:text-slate-200">{fmtMoney(a.minThreshold || 0)}</dd></div>
              </dl>
              {a.description && <p className="text-xs">{a.description}</p>}
              <p className="text-xs text-slate-500">{t('creationDate')} {fmtDate(a.createdAt, { day: 'numeric', month: 'short', year: 'numeric' })}</p>
              <button className={`${ghostBtn} w-full`} onClick={() => setDetail(a)}><Eye className="h-4 w-4" />{t('details')}</button>
            </article>
          )
        })}
      </div>
      {archived.length > 0 && <p className="text-xs text-slate-500">{t('archived')} : {archived.map((a) => a.name).join(', ')}</p>}
      {form && <AccountForm item={form === 'new' ? null : form} onClose={() => setForm(null)} onSave={form === 'new' ? addAccount : updateAccount} />}
      {del && <ConfirmDialog title={t('confirmDeleteAcc')} message={`${del.name} — ${hasHistory(del.id) ? t('archiveNote') : t('confirmDeleteAcc')}`} confirmLabel={t('delete')} onCancel={() => setDel(null)} onConfirm={() => { deleteAccount(del.id); setDel(null) }} />}
      {detail && (() => {
        const rows = transactions.filter((x) => x.accountId === detail.id).sort((a, b) => b.date.localeCompare(a.date))
        return (
          <Modal wide title={detail.name} onClose={() => setDetail(null)}>
            <p className="mb-1 text-2xl font-bold tabular-nums">{fmtMoney(balanceOf(detail))}</p>
            <p className="mb-4 text-xs text-slate-500">{t('initialBalance')} : {fmtMoney(detail.initialBalance)} · {t('alertThreshold')} : {fmtMoney(detail.minThreshold || 0)}</p>
            {rows.length ? <TxTable rows={rows} /> : <p className="py-6 text-center text-slate-500">{t('noAccTx')}</p>}
            <div className="mt-4 flex justify-end"><Link to={`/transactions?account=${detail.id}`} className={primaryBtn}>{t('seeInTx')}</Link></div>
          </Modal>)
      })()}
    </div>
  )
}
