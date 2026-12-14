import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Upload, RotateCcw, Search } from 'lucide-react'
import { useApp } from '../hooks/AppContext'
import { useData } from '../hooks/DataContext'
import TxTable from '../components/transactions/TxTable'
import ImportWizard from '../components/transactions/ImportWizard'
import EntryForm from '../components/ui/EntryForm'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import DemoBanner from '../components/ui/DemoBanner'
import AccountSelect from '../components/ui/AccountSelect'
import CategorySelect from '../components/ui/CategorySelect'
import { useOpenNew } from '../hooks/useOpenNew'
import { inputCls, primaryBtn, ghostBtn, card } from '../components/ui/Field'

export default function Transactions() {
  const { t, tl, loading, loadDemo } = useApp()
  const { transactions, activeAccounts, addTransaction, updateTransaction, deleteTransaction } = useData()
  const [params] = useSearchParams()
  const blank = { q: '', type: '', category: '', accountId: params.get('account') || '', from: '', to: '', sort: 'dateDesc' }
  const [f, setF] = useState(blank)
  const openNew = useOpenNew()
  const [form, setForm] = useState(openNew ? 'new' : null) // null | 'new' | transaction
  const [del, setDel] = useState(null)
  const [importing, setImporting] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e })

  const rows = useMemo(() => {
    const q = f.q.trim().toLowerCase()
    const list = transactions.filter((x) => (!q || tl(x.label).toLowerCase().includes(q)) && (!f.type || x.type === f.type) && (!f.category || x.category === f.category)
      && (!f.accountId || x.accountId === f.accountId) && (!f.from || x.date >= f.from) && (!f.to || x.date <= f.to))
    const by = { dateDesc: (a, b) => b.date.localeCompare(a.date), dateAsc: (a, b) => a.date.localeCompare(b.date), amountDesc: (a, b) => b.amount - a.amount, amountAsc: (a, b) => a.amount - b.amount }
    return list.sort(by[f.sort])
  }, [transactions, f, tl])

  if (!activeAccounts.length) return (
    <div className="space-y-4"><DemoBanner />
      <div className={`${card} space-y-4 p-10 text-center`}><p>{t('needAccount')}</p>
        <div className="flex justify-center gap-3"><Link to="/accounts" className={primaryBtn}>{t('createAccount')}</Link><button className={ghostBtn} onClick={loadDemo} disabled={loading}>{loading ? t('loading') : t('loadDemo')}</button></div></div></div>
  )
  return (
    <div className="space-y-5">
      <DemoBanner />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">{rows.length} {t('results')}</p>
        <div className="flex gap-2"><button className={ghostBtn} onClick={() => setImporting(true)}><Upload className="h-4 w-4" />{t('importFile')}</button><button className={primaryBtn} onClick={() => setForm('new')}><Plus className="h-4 w-4" />{t('addTransaction')}</button></div>
      </div>
      <div className={`${card} grid gap-3 sm:grid-cols-2 lg:grid-cols-4`}>
        <div className="relative sm:col-span-2"><Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden /><input className={`${inputCls} ps-9`} placeholder={t('search')} aria-label={t('search')} value={f.q} onChange={set('q')} /></div>
        <select className={inputCls} aria-label={t('type')} value={f.type} onChange={set('type')}><option value="">{t('allTypes')}</option><option value="income">{t('incoming')}</option><option value="expense">{t('outgoing')}</option></select>
        <CategorySelect all value={f.category} onChange={set('category')} />
        <AccountSelect all allLabel={t('allAccounts')} value={f.accountId} onChange={set('accountId')} />
        <input type="date" className={inputCls} aria-label={t('dateFrom')} value={f.from} onChange={set('from')} />
        <input type="date" className={inputCls} aria-label={t('dateTo')} value={f.to} onChange={set('to')} />
        <select className={inputCls} aria-label="sort" value={f.sort} onChange={set('sort')}>{['dateDesc', 'dateAsc', 'amountDesc', 'amountAsc'].map((s) => <option key={s} value={s}>{t('sort' + s[0].toUpperCase() + s.slice(1))}</option>)}</select>
        <button className={`${ghostBtn} lg:col-start-4`} onClick={() => setF({ ...blank, accountId: '' })}><RotateCcw className="h-4 w-4" />{t('resetFilters')}</button>
      </div>
      <div className={card}>{rows.length ? <TxTable rows={rows} onEdit={setForm} onDelete={setDel} /> : <p className="py-8 text-center text-slate-500">{t('noResults')}</p>}</div>
      {form && <EntryForm kind="tx" item={form === 'new' ? null : form} onClose={() => setForm(null)} onSave={form === 'new' ? addTransaction : updateTransaction} />}
      {del && <ConfirmDialog title={t('confirmDeleteTitle')} message={`${t('confirmDeleteTx')} (${del.id})`} confirmLabel={t('delete')} onCancel={() => setDel(null)} onConfirm={() => { deleteTransaction(del.id); setDel(null) }} />}
      {importing && <ImportWizard onClose={() => setImporting(false)} />}
    </div>
  )
}
