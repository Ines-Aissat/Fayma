import { useMemo, useRef, useState } from 'react'
import { UploadCloud, CheckCircle2, FileSpreadsheet } from 'lucide-react'
import Modal from '../ui/Modal'
import AccountSelect from '../ui/AccountSelect'
import { Field, inputCls, primaryBtn, ghostBtn } from '../ui/Field'
import { useApp } from '../../hooks/AppContext'
import { useData } from '../../hooks/DataContext'
import { categories } from '../../data/categories'
import { readFile, guessMapping, validateRow, normalize } from '../../utils/importer'

const FIELDS = [['date', true], ['label', true], ['amount', true], ['type', false], ['category', false]]
const fieldKey = { date: 'date', label: 'description', amount: 'amount', type: 'type', category: 'category' }

// 3 steps: upload -> preview & mapping -> confirm. Invalid rows are never imported silently.
export default function ImportWizard({ onClose }) {
  const { t, fmtMoney } = useApp()
  const { activeAccounts, importTransactions } = useData()
  const [step, setStep] = useState(1)
  const [file, setFile] = useState(null)
  const [table, setTable] = useState({ headers: [], rows: [] })
  const [map, setMap] = useState({})
  const [accountId, setAccountId] = useState(activeAccounts[0]?.id || '')
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)
  const [drag, setDrag] = useState(false)
  const input = useRef()

  const catLookup = useMemo(() => Object.fromEntries(categories.flatMap((c) => [[c, c], [normalize(t('cat_' + c)), c]])), [t])
  const parsed = useMemo(() => table.rows.map((r, i) => ({ line: i + 2, raw: r, ...validateRow(r, map, catLookup) })), [table, map, catLookup])
  const valid = parsed.filter((p) => p.ok), invalid = parsed.filter((p) => !p.ok)
  const required = FIELDS.filter(([, r]) => r).every(([k]) => map[k] !== '' && map[k] !== undefined)

  const handleFile = async (f) => {
    if (!f) return
    setError('')
    try {
      const all = await readFile(f)
      if (all.length < 2) return setError(t('emptyFile'))
      const headers = all[0].map((h) => String(h ?? '').trim())
      setFile(f); setTable({ headers, rows: all.slice(1) }); setMap(guessMapping(headers))
    } catch { setError(t('fileError')) }
  }
  const confirm = () => { importTransactions(valid.map((p) => p.tx), accountId); setDone({ ok: valid.length, bad: invalid }) }
  const errText = (p) => p.errors.map((e) => t(e)).join(', ')
  const steps = ['stepUpload', 'stepMap', 'stepConfirm']

  return (
    <Modal title={t('importTitle')} onClose={onClose} wide>
      <ol className="mb-5 flex gap-2 text-xs font-semibold" aria-label="steps">
        {steps.map((s, i) => <li key={s} aria-current={step === i + 1} className={`flex-1 rounded-full px-3 py-1.5 text-center ${step === i + 1 || done ? 'bg-brand text-white' : step > i + 1 ? 'bg-teal-soft/60 text-teal-900' : 'bg-rose-soft/30 text-slate-600 dark:bg-white/10 dark:text-slate-300'}`}>{i + 1}. {t(s)}</li>)}
      </ol>

      {done ? (
        <div className="space-y-3">
          <p className="flex items-center gap-2 text-lg font-semibold text-teal"><CheckCircle2 className="h-6 w-6" /> {t('importDone')} : {done.ok} {t('imported')}</p>
          {done.bad.length > 0 && <div><p className="mb-1 text-sm font-medium">{t('rejectedNote')}</p><ul className="max-h-48 overflow-y-auto rounded-xl bg-rose-soft/20 p-3 text-xs dark:bg-white/5">{done.bad.map((p) => <li key={p.line}>{t('line')} {p.line} — {errText(p)}</li>)}</ul></div>}
          <div className="flex justify-end"><button className={primaryBtn} onClick={onClose} autoFocus>{t('close')}</button></div>
        </div>
      ) : step === 1 ? (
        <div className="space-y-4">
          <div onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0]) }}
            className={`flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-10 text-center transition ${drag ? 'border-brand bg-brand/5' : 'border-rose-soft dark:border-white/20'}`}>
            <UploadCloud className="h-10 w-10 text-rose" aria-hidden />
            <p className="text-sm">{t('dropHere')}</p>
            <button className={ghostBtn} onClick={() => input.current.click()}>{t('chooseFile')}</button>
            <input ref={input} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={(e) => handleFile(e.target.files[0])} aria-label={t('chooseFile')} />
          </div>
          {error && <p role="alert" className="text-sm font-medium text-berry">{error}</p>}
          {file && !error && <p className="flex items-center gap-2 text-sm"><FileSpreadsheet className="h-5 w-5 text-teal" /> <b>{file.name}</b> · {(file.size / 1024).toFixed(1)} KB · {table.rows.length} {t('line').toLowerCase()}s</p>}
          <div className="flex justify-end"><button className={primaryBtn} disabled={!file || !!error} onClick={() => setStep(2)}>{t('next')}</button></div>
        </div>
      ) : step === 2 ? (
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('mapHint')}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {FIELDS.map(([k, req]) => (
              <Field key={k} label={`${t(fieldKey[k])}${req ? ' *' : ''}`}>
                <select className={inputCls} value={map[k] ?? ''} onChange={(e) => setMap({ ...map, [k]: e.target.value })}>
                  <option value="">{t('notMapped')}</option>{table.headers.map((h, i) => <option key={i} value={i}>{h || `#${i + 1}`}</option>)}
                </select>
              </Field>
            ))}
            <Field label={`${t('destAccount')} *`}><AccountSelect value={accountId} onChange={setAccountId} /></Field>
          </div>
          <p className="text-sm font-medium">{t('preview')}</p>
          <div className="max-h-64 overflow-auto rounded-xl border border-rose-soft/40 dark:border-white/10">
            <table className="w-full min-w-[560px] text-xs">
              <tbody>{parsed.slice(0, 12).map((p) => (
                <tr key={p.line} className={`border-b border-rose-soft/20 dark:border-white/5 ${p.ok ? '' : 'bg-berry/10'}`}>
                  <td className="px-2 py-1.5 text-slate-500">{p.line}</td>
                  {p.ok ? <><td className="px-2">{p.tx.date}</td><td className="px-2">{p.tx.label}</td><td className="px-2">{t(p.tx.type === 'income' ? 'incoming' : 'outgoing')}</td><td className="px-2 text-end tabular-nums">{fmtMoney(p.tx.amount)}</td></>
                    : <td colSpan={4} className="px-2 py-1.5 font-medium text-berry">{errText(p)} · <span className="font-normal text-slate-500">{p.raw.join(' | ').slice(0, 70)}</span></td>}
                </tr>))}</tbody>
            </table>
          </div>
          <div className="flex justify-between"><button className={ghostBtn} onClick={() => setStep(1)}>{t('back')}</button><button className={primaryBtn} disabled={!required || !accountId} onClick={() => setStep(3)}>{t('next')}</button></div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-teal-soft/50 p-4 dark:bg-teal/20"><p className="text-xs">{t('validRows')}</p><p className="text-2xl font-bold">{valid.length}</p></div>
            <div className="rounded-2xl bg-rose-soft/40 p-4 dark:bg-berry/20"><p className="text-xs">{t('invalidRows')}</p><p className="text-2xl font-bold">{invalid.length}</p></div>
          </div>
          {invalid.length > 0 && <ul className="max-h-40 overflow-y-auto rounded-xl bg-rose-soft/20 p-3 text-xs dark:bg-white/5">{invalid.map((p) => <li key={p.line}>{t('line')} {p.line} — {errText(p)}</li>)}</ul>}
          {!valid.length && <p className="text-sm font-medium text-berry">{t('noValid')}</p>}
          <div className="flex justify-between"><button className={ghostBtn} onClick={() => setStep(2)}>{t('back')}</button><button className={primaryBtn} disabled={!valid.length} onClick={confirm}>{t('confirmImport')}</button></div>
        </div>
      )}
    </Modal>
  )
}
