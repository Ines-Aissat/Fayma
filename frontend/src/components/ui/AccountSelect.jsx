import { useData } from '../../hooks/DataContext'
import { inputCls } from './Field'

// Lists active accounts (plus the currently selected one, even if archived).
export default function AccountSelect({ value, onChange, all, allLabel }) {
  const { accounts } = useData()
  const opts = accounts.filter((a) => !a.archived || a.id === value)
  return (
    <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
      {all && <option value="">{allLabel}</option>}
      {opts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
    </select>
  )
}
