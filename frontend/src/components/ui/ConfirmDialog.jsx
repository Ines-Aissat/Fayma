import Modal from './Modal'
import { primaryBtn, ghostBtn } from './Field'
import { useApp } from '../../hooks/AppContext'

export default function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }) {
  const { t } = useApp()
  return (
    <Modal title={title} onClose={onCancel}>
      <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button className={ghostBtn} onClick={onCancel}>{t('cancel')}</button>
        <button className={primaryBtn} onClick={onConfirm} autoFocus>{confirmLabel}</button>
      </div>
    </Modal>
  )
}
