import { Lightbulb } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'

// Daily tip. Text comes from predefined mock data (no LLM connected yet).
export default function AssistantInsight({ text }) {
  const { t, tl } = useApp()
  return (
    <section className="rounded-2xl border border-teal-soft/50 border-s-4 border-s-rose-soft bg-white p-5 shadow-sm dark:border-white/10 dark:border-s-rose-soft/60 dark:bg-[#211D26]">
      <h3 className="mb-2 flex items-center gap-2 font-semibold"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-soft/40 text-berry dark:bg-berry/20 dark:text-rose-soft"><Lightbulb className="h-4 w-4" aria-hidden /></span>{t('tipTitle')}</h3>
      <p className="text-sm leading-relaxed">{tl(text)}</p>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{t('advisory')}</p>
    </section>
  )
}
