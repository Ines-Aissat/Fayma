import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

// Lets quick-action links like /transactions?new=1 open the "add" form once, then cleans the URL.
export function useOpenNew() {
  const [params, setParams] = useSearchParams()
  const [initial] = useState(() => params.get('new') === '1')
  useEffect(() => { if (initial) setParams((p) => { p.delete('new'); return p }, { replace: true }) }, [initial, setParams])
  return initial
}
