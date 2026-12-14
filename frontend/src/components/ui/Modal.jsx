import { useEffect } from 'react'
import { X } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'

// Accessible modal: Escape closes it, click on backdrop closes it.
export default function Modal({ title, onClose, children, wide }) {
  const { t } = useApp()
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl dark:bg-[#211D26] sm:rounded-3xl sm:p-6 ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} aria-label={t('close')} className="rounded-lg p-1.5 hover:bg-teal-soft/25 dark:hover:bg-white/10"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}
