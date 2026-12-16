import { Link } from 'react-router-dom'
import { PencilLine } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'
import { primaryBtn } from '../ui/Field'

// Shown when no data is loaded yet: start by recording your first transaction.
export default function OnboardingCard() {
  const { t } = useApp()
  return (
    <section className="rounded-2xl border border-rose-soft/50 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#211D26] sm:p-8">
      <h3 className="text-xl font-semibold sm:text-2xl">{t('onbTitle')}</h3>
      <p className="mt-1 text-slate-500 dark:text-slate-400">{t('onbSub')}</p>
      <div className="mt-6 grid gap-4 md:grid-cols-1">
        <div className="flex flex-col items-start gap-3 rounded-2xl bg-teal-soft/30 p-5 dark:bg-teal/10">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-teal-dark dark:bg-white/10 dark:text-teal-soft">
            <PencilLine className="h-5 w-5" aria-hidden />
          </span>
          <h4 className="font-semibold">{t('onbOwnTitle')}</h4>
          <p className="flex-1 text-sm text-slate-600 dark:text-slate-300">{t('onbOwnText')}</p>
          <Link to="/transactions" className={primaryBtn}>{t('onbOwnBtn')}</Link>
        </div>
      </div>
    </section>
  )
}