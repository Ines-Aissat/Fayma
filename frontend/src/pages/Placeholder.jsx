import { Construction } from 'lucide-react'
import { useApp } from '../hooks/AppContext'

// Shared placeholder for pages planned in later phases.
export default function Placeholder({ titleKey }) {
  const { t } = useApp()
  return (
    <div className="rounded-3xl border border-rose-soft/40 bg-white p-12 text-center shadow-sm dark:border-white/10 dark:bg-[#211D26]">
      <Construction className="mx-auto mb-4 h-10 w-10 text-rose" aria-hidden />
      <h2 className="text-xl font-semibold">{t(titleKey)}</h2>
      <p className="mt-2 text-slate-500 dark:text-slate-400">{t('soon')}</p>
    </div>
  )
}
