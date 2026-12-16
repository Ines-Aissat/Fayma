import { useState } from 'react'
import Modal from './Modal'
import { Field, inputCls, primaryBtn, ghostBtn } from './Field'
import CategorySelect from './CategorySelect'
import { useApp } from '../../hooks/AppContext'
import { todayISO, labelOf } from '../../utils/finance'
import { RECURRENCES } from '../../utils/recurrence'

const SINGLE_ACCOUNT_ID = 'ACC-0001'

// One form for transactions AND future events (same fields). kind: 'tx' | 'event'
export default function EntryForm({ kind, item, onClose, onSave }) {
  const { t, lang } = useApp()
  const isEv = kind === 'event'
  const [f, setF] = useState(() =>
    item
      ? {
          label: labelOf(item.label, lang),
          amount: String(item.amount),
          type: item.type,
          category: item.category,
          date: item.date,
          accountId: item.accountId || SINGLE_ACCOUNT_ID,
          notes: item.notes || '',
          recurrence: item.recurrence || 'none',
          end_date: item.end_date || '',
        }
      : {
          label: '',
          amount: '',
          type: isEv ? 'expense' : 'income',
          category: 'autre',
          date: todayISO(),
          accountId: SINGLE_ACCOUNT_ID,
          notes: '',
          recurrence: 'none',
          end_date: '',
        }
  )
  const [err, setErr] = useState({})
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e })

  const submit = (e) => {
    e.preventDefault()
    const er = {}
    const amount = Number(String(f.amount).replace(',', '.'))
    if (!f.label.trim()) er.label = t('errRequired')
    if (!f.amount || !Number.isFinite(amount) || amount <= 0) er.amount = t('errPositive')
    if (!f.date || isNaN(new Date(f.date))) er.date = t('errDateInvalid')
    if (isEv && f.recurrence !== 'none' && f.end_date && f.end_date < f.date) er.end_date = t('errEndDate')
    setErr(er)
    if (Object.keys(er).length) return
    // keep the original i18n label object if the text was not changed
    const label = item && typeof item.label !== 'string' && f.label === labelOf(item.label, lang) ? item.label : f.label.trim()
    onSave({
      ...item,
      label,
      amount,
      type: f.type,
      category: f.category,
      date: f.date,
      accountId: f.accountId || SINGLE_ACCOUNT_ID,
      notes: f.notes.trim(),
      ...(isEv ? { recurrence: f.recurrence, end_date: f.recurrence !== 'none' && f.end_date ? f.end_date : null } : {}),
    })
    onClose()
  }

  const title = t(isEv ? (item ? 'editEvent' : 'addEvent') : (item ? 'editTransaction' : 'addTransaction'))
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-3">
        <Field label={t('description')} error={err.label}>
          <input className={inputCls} value={f.label} onChange={set('label')} autoFocus />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('amount')} error={err.amount}>
            <input className={inputCls} inputMode="decimal" value={f.amount} onChange={set('amount')} />
          </Field>
          <Field label={t('type')}>
            <select className={inputCls} value={f.type} onChange={set('type')}>
              <option value="income">{t(isEv ? 'expectedIncome' : 'incoming')}</option>
              <option value="expense">{t(isEv ? 'plannedExpense' : 'outgoing')}</option>
            </select>
          </Field>
          <Field label={t('category')}>
            <CategorySelect value={f.category} onChange={set('category')} />
          </Field>
          <Field label={t(isEv ? (f.recurrence !== 'none' ? 'firstDate' : 'expectedDate') : 'date')} error={err.date}>
            <input type="date" className={inputCls} value={f.date} onChange={set('date')} />
          </Field>
        </div>
        {isEv && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('recurrence')}>
              <select className={inputCls} value={f.recurrence} onChange={set('recurrence')}>
                {RECURRENCES.map((r) => (
                  <option key={r} value={r}>{t('rec_' + r)}</option>
                ))}
              </select>
            </Field>
            {f.recurrence !== 'none' && (
              <Field label={t('repeatUntil')} error={err.end_date}>
                <input type="date" className={inputCls} value={f.end_date} min={f.date} onChange={set('end_date')} />
              </Field>
            )}
          </div>
        )}
        <Field label={t('notes')}>
          <textarea className={inputCls} rows={2} value={f.notes} onChange={set('notes')} />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={ghostBtn} onClick={onClose}>{t('cancel')}</button>
          <button type="submit" className={primaryBtn}>{t('save')}</button>
        </div>
      </form>
    </Modal>
  )
}
