import { Lightbulb } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'

// Text comes from predefined mock data (no LLM connected yet).
export default function AssistantInsight({ text }) {
  const { t, tl } = useApp()
  return (
    <section className="rounded-3xl border border-teal/30 bg-teal-soft/40 p-5 dark:border-teal/30 dark:bg-teal/10">
      <h3 className="mb-2 flex items-center gap-2 font-semibold"><Lightbulb className="h-5 w-5 text-teal" aria-hidden /> {t('assistant')}</h3>
      <span className="mb-2 inline-block rounded-full bg-white/70 px-2.5 py-0.5 text-xs font-semibold text-teal-900 dark:bg-white/10 dark:text-teal-soft">{t('suggestion')}</span>
      <p className="text-sm leading-relaxed">{tl(text)}</p>
      <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">{t('advisory')}</p>
    </section>
  )
}
