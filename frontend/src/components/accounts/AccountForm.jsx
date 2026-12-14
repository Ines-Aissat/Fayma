import { useState } from 'react'
import Modal from '../ui/Modal'
import { Field, inputCls, primaryBtn, ghostBtn } from '../ui/Field'
import { useApp } from '../../hooks/AppContext'
import { accountTypes } from '../../data/categories'

export default function AccountForm({ item, onClose, onSave }) {
  const { t } = useApp()
  const [f, setF] = useState(item ? { ...item, initialBalance: String(item.initialBalance), minThreshold: String(item.minThreshold ?? 0) } : { name: '', type: 'cash', initialBalance: '0', minThreshold: '0', description: '' })
  const [err, setErr] = useState({})
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const num = (v) => (String(v).trim() === '' ? NaN : Number(String(v).replace(',', '.')))
  const submit = (e) => {
    e.preventDefault()
    const er = {}, init = num(f.initialBalance), min = num(f.minThreshold)
    if (!f.name.trim()) er.name = t('errRequired')
    if (!Number.isFinite(init)) er.initialBalance = t('errNumber')
    if (!Number.isFinite(min) || min < 0) er.minThreshold = t('errNumber')
    setErr(er)
    if (Object.keys(er).length) return
    onSave({ ...item, name: f.name.trim(), type: f.type, initialBalance: init, minThreshold: min, description: f.description.trim() })
    onClose()
  }
  return (
    <Modal title={t(item ? 'editAccount' : 'newAccount')} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-3">
        <Field label={t('accName')} error={err.name}><input className={inputCls} value={f.name} onChange={set('name')} autoFocus /></Field>
        <Field label={t('accType')}><select className={inputCls} value={f.type} onChange={set('type')}>{accountTypes.map((x) => <option key={x} value={x}>{t('type_' + x)}</option>)}</select></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('initialBalance')} error={err.initialBalance}><input className={inputCls} inputMode="decimal" value={f.initialBalance} onChange={set('initialBalance')} /></Field>
          <Field label={t('alertThreshold')} error={err.minThreshold}><input className={inputCls} inputMode="decimal" value={f.minThreshold} onChange={set('minThreshold')} /></Field>
        </div>
        <Field label={t('description')}><textarea rows={2} className={inputCls} value={f.description} onChange={set('description')} /></Field>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t('balanceNote')}</p>
        <div className="flex justify-end gap-2 pt-2"><button type="button" className={ghostBtn} onClick={onClose}>{t('cancel')}</button><button type="submit" className={primaryBtn}>{t('save')}</button></div>
      </form>
    </Modal>
  )
}
