import { useState } from 'react'
import { Eye, EyeOff, Mail, Lock, Store, Moon, Sun, Sparkles, Loader2, ShieldCheck } from 'lucide-react'
import { useApp } from '../hooks/AppContext'
import { useAuth } from '../hooks/AuthContext'
import { languages } from '../i18n/translations'
import { Field, inputCls, primaryBtn, ghostBtn } from '../components/ui/Field'
import logoFayma from '../assets/fayma_logo.png'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const errorKeys = { invalid_credentials: 'errCredentials', email_exists: 'errEmailExists' }

// Login / Sign-up screen with a one-click demo mode.
export default function Auth() {
  const { t, theme, setTheme, lang, setLang } = useApp()
  const { login, register, loginAsDemo } = useAuth()
  const [mode, setMode] = useState('login')
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [show, setShow] = useState(false)
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)
  const reg = mode === 'register'
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const changeMode = (m) => { setMode(m); setErr({}) }

  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (reg && !f.name.trim()) er.name = t('errRequired')
    if (!EMAIL_RE.test(f.email.trim())) er.email = t('errEmail')
    if (reg ? f.password.length < 6 : !f.password) er.password = t(reg ? 'errPasswordLen' : 'errRequired')
    setErr(er)
    if (Object.keys(er).length) return
    setBusy(true)
    try { await (reg ? register(f) : login(f)) } // on success the app switches to the dashboard
    catch (x) { setErr({ form: t(errorKeys[x.code] || 'errGeneric') }); setBusy(false) }
  }
  const demo = async () => { setBusy(true); await loginAsDemo() }
  const tab = (m) => `flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${mode === m ? 'bg-brand text-white shadow-sm' : 'text-slate-600 hover:text-brand dark:text-slate-300'}`

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-brand p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <span className="absolute -end-24 -top-24 h-72 w-72 rounded-full bg-rose-soft/30" aria-hidden />
        <span className="absolute -bottom-20 -start-20 h-60 w-60 rounded-full bg-teal/30" aria-hidden />
        <p className="relative text-2xl font-bold tracking-wide">FAYMA</p>
        <div className="relative space-y-3">
          <h2 className="text-4xl font-bold leading-tight">{t('authWelcome')}</h2>
          <p className="max-w-sm text-lg text-white/90">{t('authTagline')}</p>
        </div>
        <p className="relative flex max-w-sm items-start gap-2 text-sm text-white/85"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />{t('advisory')}</p>
      </aside>

      <main className="flex flex-col p-4 sm:p-8">
        <div className="flex justify-end gap-2">
          <div role="group" aria-label={t('language')} className="flex rounded-xl border border-teal-soft/40 bg-white p-0.5 dark:border-white/10 dark:bg-[#211D26]">
            {languages.map((l) => (
              <button key={l.code} onClick={() => setLang(l.code)} aria-pressed={lang === l.code}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${lang === l.code ? 'bg-brand text-white' : 'text-slate-500 hover:text-brand dark:text-slate-400'}`}>{l.label}</button>
            ))}
          </div>
          <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={t('theme')}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-soft/40 bg-white text-slate-600 dark:border-white/10 dark:bg-[#211D26] dark:text-slate-300">
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
          <img src={logoFayma} alt="Fayma" className="mb-6 h-16 w-auto self-start rounded-xl object-contain lg:hidden" />
          <h1 className="text-2xl font-bold">{t('authWelcome')}</h1>
          <p className="mb-6 mt-1 text-sm text-slate-500 dark:text-slate-400">{t('authTagline')}</p>

          <div role="tablist" className="mb-5 flex gap-1 rounded-xl bg-teal-soft/30 p-1 dark:bg-white/5">
            <button role="tab" aria-selected={!reg} className={tab('login')} onClick={() => changeMode('login')}>{t('tabLogin')}</button>
            <button role="tab" aria-selected={reg} className={tab('register')} onClick={() => changeMode('register')}>{t('tabRegister')}</button>
          </div>

          <form onSubmit={submit} noValidate className="space-y-4 rounded-3xl border border-teal-soft/40 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#211D26] sm:p-6">
            {reg && (
              <Field label={t('shopName')} error={err.name}>
                <span className="relative block"><Store className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden />
                  <input className={`${inputCls} ps-9`} value={f.name} onChange={set('name')} autoComplete="organization" autoFocus /></span>
              </Field>
            )}
            <Field label={t('email')} error={err.email}>
              <span className="relative block"><Mail className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden />
                <input type="email" dir="ltr" className={`${inputCls} ps-9`} value={f.email} onChange={set('email')} autoComplete="email" autoFocus={!reg} /></span>
            </Field>
            <Field label={t('password')} error={err.password}>
              <span className="relative block"><Lock className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden />
                <input type={show ? 'text' : 'password'} dir="ltr" className={`${inputCls} px-9`} value={f.password} onChange={set('password')} autoComplete={reg ? 'new-password' : 'current-password'} />
                <button type="button" onClick={() => setShow(!show)} aria-label={t(show ? 'hidePassword' : 'showPassword')} className="absolute end-2 top-1.5 rounded-lg p-1.5 text-slate-500 hover:text-brand">
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></span>
            </Field>
            {err.form && <p role="alert" className="rounded-xl bg-berry/10 px-3 py-2 text-sm font-medium text-berry">{err.form}</p>}
            <button type="submit" disabled={busy} className={`${primaryBtn} w-full`}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{t(reg ? 'tabRegister' : 'tabLogin')}</button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-rose-soft/40 dark:bg-white/10" />{t('authOr')}<span className="h-px flex-1 bg-rose-soft/40 dark:bg-white/10" /></div>
          <button onClick={demo} disabled={busy} className={`${ghostBtn} w-full border-teal/50 text-teal hover:bg-teal-soft/30 dark:border-teal/50`}><Sparkles className="h-4 w-4" />{t('demoMode')}</button>
          <p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">{t('demoHint')}</p>
          <p className="mt-6 text-center text-xs text-slate-400">{t('mockNote')}</p>
        </div>
      </main>
    </div>
  )
}
