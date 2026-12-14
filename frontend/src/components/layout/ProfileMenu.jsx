import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, RefreshCw, ChevronDown } from 'lucide-react'
import { useApp } from '../../hooks/AppContext'
import { useAuth } from '../../hooks/AuthContext'

// Merchant profile button with a dropdown: name, email, switch account, log out.
export default function ProfileMenu() {
  const { t } = useApp()
  const { user, isDemo, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef()
  const name = isDemo ? t('merchant') : user.name

  useEffect(() => { // close on outside click or Escape
    if (!open) return
    const click = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const key = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', click); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', click); document.removeEventListener('keydown', key) }
  }, [open])

  // "Switch account" and "Log out" both end the session; the login screen then lets another user sign in.
  const leave = async () => { setOpen(false); navigate('/login', { replace: true }); await logout() }
  const item = 'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition hover:bg-teal-soft/25 dark:hover:bg-white/10'

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label={`${t('profileMenu')}: ${name}`}
        className="flex items-center gap-2.5 rounded-xl p-1 pe-2 transition hover:bg-teal-soft/20 dark:hover:bg-white/10">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-soft font-semibold uppercase text-teal-900">{name.trim().charAt(0) || 'M'}</span>
        <span className="hidden max-w-[10rem] truncate text-sm font-medium sm:inline">{name}</span>
        <ChevronDown className={`hidden h-4 w-4 text-slate-400 transition sm:block ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute end-0 top-full z-30 mt-2 w-64 rounded-2xl border border-teal-soft/40 bg-white p-2 shadow-lg dark:border-white/10 dark:bg-[#211D26]">
          <div className="border-b border-teal-soft/30 px-3 pb-2 pt-1 dark:border-white/10">
            <p className="truncate text-sm font-semibold">{name}</p>
            <p dir="ltr" className="truncate text-xs text-slate-500 dark:text-slate-400 ltr:text-left rtl:text-right">{isDemo ? t('demoBadge') : user.email}</p>
          </div>
          <button role="menuitem" className={`${item} mt-1`} onClick={leave} autoFocus><RefreshCw className="h-4 w-4 text-teal" aria-hidden />{t('switchAccount')}</button>
          <button role="menuitem" className={`${item} text-berry`} onClick={leave}><LogOut className="h-4 w-4" aria-hidden />{t('logout')}</button>
        </div>
      )}
    </div>
  )
}
