import { Link } from 'react-router-dom'
import { PencilLine, Sparkles, Loader2 } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'
import { primaryBtn, ghostBtn } from '../ui/Field'

// Shown when no data is loaded yet: two clear ways to start.
export default function OnboardingCard() {
  const { t, loading, loadDemo } = useApp()
  return (
    <section className="rounded-2xl border border-teal-soft/50 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#211D26] sm:p-8">
      <h3 className="text-xl font-semibold sm:text-2xl">{t('onbTitle')}</h3>
      <p className="mt-1 text-slate-500 dark:text-slate-400">{t('onbSub')}</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="flex flex-col items-start gap-3 rounded-2xl bg-teal-soft/30 p-5 dark:bg-brand/10">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-dark dark:bg-white/10 dark:text-teal-soft"><PencilLine className="h-5 w-5" aria-hidden /></span>
          <h4 className="font-semibold">{t('onbOwnTitle')}</h4>
          <p className="flex-1 text-sm text-slate-600 dark:text-slate-300">{t('onbOwnText')}</p>
          <Link to="/accounts?new=1" className={primaryBtn}>{t('onbOwnBtn')}</Link>
        </div>
        <div className="flex flex-col items-start gap-3 rounded-2xl bg-rose-soft/25 p-5 dark:bg-berry/10">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-berry dark:bg-white/10 dark:text-rose-soft"><Sparkles className="h-5 w-5" aria-hidden /></span>
          <h4 className="font-semibold">{t('onbDemoTitle')}</h4>
          <p className="flex-1 text-sm text-slate-600 dark:text-slate-300">{t('onbDemoText')}</p>
          <button onClick={loadDemo} disabled={loading} className={ghostBtn}>{loading && <Loader2 className="h-4 w-4 animate-spin" />}{loading ? t('loading') : t('loadDemo')}</button>
        </div>
      </div>
    </section>
  )
}
