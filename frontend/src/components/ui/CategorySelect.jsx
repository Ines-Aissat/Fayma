import { categories } from '../../data/categories'
import { useApp } from '../../hooks/AppContext'
import { inputCls } from './Field'

export default function CategorySelect({ value, onChange, all }) {
  const { t } = useApp()
  return (
    <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
      {all && <option value="">{t('allCategories')}</option>}
      {categories.map((c) => <option key={c} value={c}>{t('cat_' + c)}</option>)}
    </select>
  )
}
