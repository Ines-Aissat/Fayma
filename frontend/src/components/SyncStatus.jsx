import { useApp } from '../hooks/AppContext'
import { useData } from '../hooks/DataContext'

const TXT = {
  fr: { loading: 'Chargement de vos données…', loadErr: 'Impossible de charger vos données.', retry: 'Réessayer', saveErr: 'Modifications non enregistrées. Nouvelle tentative automatique…' },
  en: { loading: 'Loading your data…', loadErr: 'Could not load your data.', retry: 'Retry', saveErr: 'Changes not saved. Retrying automatically…' },
  ar: { loading: 'جارٍ تحميل بياناتك…', loadErr: 'تعذّر تحميل بياناتك.', retry: 'إعادة المحاولة', saveErr: 'لم يتم حفظ التغييرات. إعادة المحاولة تلقائياً…' },
}

// Full-screen state shown while the user's data is being fetched (or if fetching failed).
export function SyncScreen() {
  const { lang } = useApp()
  const { syncStatus } = useData()
  const x = TXT[lang] || TXT.fr
  const failed = syncStatus.load === 'error'
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center" role="status" aria-live="polite">
      {failed ? (
        <>
          <p className="text-sm text-red-600 dark:text-red-400">{x.loadErr}</p>
          <button onClick={syncStatus.reload} className="rounded-xl bg-rose px-4 py-2 text-sm text-white">{x.retry}</button>
        </>
      ) : (
        <>
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-rose border-t-transparent" aria-hidden />
          <p className="text-sm text-slate-500">{x.loading}</p>
        </>
      )}
    </div>
  )
}

// Small notice, only visible when saving to the server failed.
export function SaveBanner() {
  const { lang } = useApp()
  const { syncStatus } = useData()
  const x = TXT[lang] || TXT.fr
  if (syncStatus.save !== 'error') return null
  return (
    <div className="fixed inset-x-0 bottom-4 z-50 mx-auto flex w-fit max-w-[92vw] items-center gap-3 rounded-2xl bg-red-600 px-4 py-2 text-sm text-white shadow-lg" role="alert">
      <span>{x.saveErr}</span>
      <button onClick={syncStatus.retrySave} className="rounded-lg bg-white/20 px-2 py-1">{x.retry}</button>
    </div>
  )
}
