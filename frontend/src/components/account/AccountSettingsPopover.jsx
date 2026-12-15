import { useState } from 'react'
import { Settings } from 'lucide-react'
import Modal from '../ui/Modal'
import { Field, inputCls, ghostBtn, primaryBtn } from '../ui/Field'
import { useData } from '../../hooks/DataContext'
import { useApp } from '../../hooks/AppContext'

// '' or garbage -> null, so an empty field is never silently saved as 0.
const toNum = (v) => {
  const s = String(v).trim().replace(/\s/g, '').replace(',', '.')
  if (!s) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

function SettingsForm({ onClose }) {
  const { t } = useApp()
  const { account, updateAccount, setAccount } = useData()
  const [initialBalance, setInitialBalance] = useState(() => String(account?.initialBalance ?? 0))
  const [minThreshold, setMinThreshold] = useState(() => String(account?.minThreshold ?? 0))
  const [errors, setErrors] = useState({})

  const submit = (e) => {
    e.preventDefault()
    const ib = toNum(initialBalance)
    const mt = toNum(minThreshold)
    const next = {}
    if (ib === null) next.initialBalance = t('errNumberAny')
    if (mt === null || mt < 0) next.minThreshold = t('errNumber')
    setErrors(next)
    if (Object.keys(next).length) return
    const patch = { initialBalance: ib, minThreshold: mt }
    account ? updateAccount(patch) : setAccount(patch)
    onClose()
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">ACC-0001 · DZD</p>
      <Field label={t('initialBalance')} error={errors.initialBalance}>
        <input type="number" step="0.01" className={inputCls} value={initialBalance} onChange={(e) => setInitialBalance(e.target.value)} autoFocus />
      </Field>
      <Field label={t('alertThreshold')} error={errors.minThreshold}>
        <input type="number" min="0" step="0.01" className={inputCls} value={minThreshold} onChange={(e) => setMinThreshold(e.target.value)} />
      </Field>
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" className={ghostBtn} onClick={onClose}>{t('cancel')}</button>
        <button type="submit" className={primaryBtn}>{t('save')}</button>
      </div>
    </form>
  )
}

// Button + modal to edit initialBalance / minThreshold of the single account.
export default function AccountSettingsPopover({ className = '' }) {
  const { t } = useApp()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={`${ghostBtn} ${className}`} onClick={() => setOpen(true)}>
        <Settings className="h-4 w-4" aria-hidden />{t('accountSettings')}
      </button>
      {open && (
        <Modal title={t('accountSettings')} onClose={() => setOpen(false)}>
          <SettingsForm onClose={() => setOpen(false)} />
        </Modal>
      )}
    </>
  )
}