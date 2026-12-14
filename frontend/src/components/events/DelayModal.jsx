import { useState } from 'react'
import Modal from '../ui/Modal'
import { Field, inputCls, primaryBtn, ghostBtn } from '../ui/Field'
import { useApp } from '../../hooks/AppContext'
import { addDaysISO } from '../../utils/finance'

// Forecast-only scenario: the original date is never overwritten.
export default function DelayModal({ event, onApply, onClose }) {
  const { t, tl, fmtDate } = useApp()
  const [days, setDays] = useState(String(event.delayDays || 7))
  const n = Math.floor(Number(days)), ok = Number.isFinite(n) && n >= 1 && n <= 365
  const long = { day: 'numeric', month: 'long', year: 'numeric' }
  return (
    <Modal title={`${t('simulateDelay')} — ${tl(event.label)}`} onClose={onClose}>
      <div className="space-y-3">
        <Field label={t('delayDays')} error={!ok && t('errNumber')}><input type="number" min="1" max="365" className={inputCls} value={days} onChange={(e) => setDays(e.target.value)} autoFocus /></Field>
        <dl className="grid grid-cols-2 gap-3 rounded-2xl bg-teal-soft/40 p-4 text-sm dark:bg-teal/15">
          <div><dt className="text-xs text-slate-500">{t('originalDate')}</dt><dd className="font-semibold">{fmtDate(event.date, long)}</dd></div>
          <div><dt className="text-xs text-slate-500">{t('simulatedDate')}</dt><dd className="font-semibold text-brand">{ok ? fmtDate(addDaysISO(event.date, n), long) : '—'}</dd></div>
        </dl>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t('delayNote')}</p>
        <div className="flex justify-end gap-2"><button className={ghostBtn} onClick={onClose}>{t('cancel')}</button><button className={primaryBtn} disabled={!ok} onClick={() => { onApply(event.id, n); onClose() }}>{t('applyDelay')}</button></div>
      </div>
    </Modal>
  )
}
