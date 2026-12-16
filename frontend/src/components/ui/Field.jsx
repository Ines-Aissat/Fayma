export const inputCls = 'w-full rounded-xl border border-rose-soft/60 bg-white px-3 py-2 text-sm outline-none transition focus:border-brand dark:border-white/15 dark:bg-[#17141A]'
export const primaryBtn = 'inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark disabled:opacity-50'
export const ghostBtn = 'inline-flex items-center justify-center gap-2 rounded-xl border border-rose-soft/60 bg-white px-4 py-2.5 text-sm font-medium transition hover:bg-rose-soft/20 dark:border-white/15 dark:bg-transparent dark:hover:bg-white/10'
export const iconBtn = 'rounded-lg p-2 text-slate-500 transition hover:bg-rose-soft/25 hover:text-brand dark:text-slate-400 dark:hover:bg-white/10'
export const card = 'rounded-3xl border border-rose-soft/40 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#211D26]'

// Label wraps its control, so screen readers read them together.
export function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {error && <span role="alert" className="mt-1 block text-xs font-medium text-berry">{error}</span>}
    </label>
  )
}
