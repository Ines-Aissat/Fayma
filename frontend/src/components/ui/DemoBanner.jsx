import { useState } from 'react'
import { useApp } from '../../hooks/AppContext'
import { useData } from '../../hooks/DataContext'
import ConfirmDialog from './ConfirmDialog'

// Shown on data pages while the synthetic scenario is loaded.
export default function DemoBanner() {
  const { t } = useApp()
  const { demoLoaded, clearData } = useData()
  const [ask, setAsk] = useState(false)
  if (!demoLoaded) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-teal-soft/50 px-4 py-2.5 text-xs dark:bg-teal/15">
      <span><b>{t('demoBadge')}</b> · {t('demoNote')}</span>
      <button onClick={() => setAsk(true)} className="font-semibold text-berry underline">{t('resetData')}</button>
      {ask && <ConfirmDialog title={t('resetData')} message={t('resetConfirm')} confirmLabel={t('resetData')} onCancel={() => setAsk(false)} onConfirm={() => { clearData(); setAsk(false) }} />}
    </div>
  )
}
