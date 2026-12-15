import { useEffect, useMemo, useState } from 'react'
import { useData } from './DataContext'
import { useApp } from './AppContext'
import { getForecast } from '../services/api'
import { normalizeApiResponse, localForecast, describeError, toChartRows } from '../utils/forecast'

// Calls POST /api/forecast whenever the request changes (horizon, transactions, events, delays...) or on `refresh()`.
// - the previous result stays on screen while a new one loads (`loading` is true, no flicker);
// - fewer than 28 days of history -> the backend is not called (it would answer 400), a local estimate is shown + a warning;
// - API unreachable / error -> graceful fallback to the local demo engine, `mode` becomes 'demo' and `fallback` says why.
export function useForecast(initialHorizon = 30) {
  const { forecastRequest } = useData()
  const { setApiMode } = useApp()
  const [horizon, setHorizon] = useState(initialHorizon)
  const [tick, setTick] = useState(0)
  const req = useMemo(() => forecastRequest(horizon), [forecastRequest, horizon])
  // Serialized request: it is the effect's dependency, so any change in data, delays or horizon triggers a new call.
  const key = useMemo(() => JSON.stringify({ payload: req.payload, ready: req.ready }), [req])
  const runKey = `${key}#${tick}`
  const empty = !req.payload.transactions.length
  const [state, setState] = useState({ result: null, payload: null, mode: null, fallback: null, updatedAt: null, settledKey: null })

  useEffect(() => {
    const { payload, ready } = JSON.parse(key)
    if (!payload.transactions.length) { setApiMode(null); return }
    let cancelled = false
    const ctrl = new AbortController()
    const commit = (result, mode, fallback = null) => {
      if (cancelled) return
      setState({ result, payload, mode, fallback, updatedAt: Date.now(), settledKey: `${key}#${tick}` })
      setApiMode(mode)
    }
    const run = async () => {
      if (!ready) return commit(localForecast(payload), 'demo', { reason: 'shortHistory' })
      try {
        commit(normalizeApiResponse(await getForecast(payload, { signal: ctrl.signal })), 'live')
      } catch (err) {
        if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') return
        const e = describeError(err)
        commit(localForecast(payload), 'demo', { reason: e.kind, status: e.status, detail: e.detail })
      }
    }
    const timer = setTimeout(run, 200) // small debounce: several quick toggles = one request
    return () => { cancelled = true; clearTimeout(timer); ctrl.abort() }
  }, [key, tick, setApiMode])

  const chartRows = useMemo(() => (state.result && state.payload ? toChartRows(state.result, state.payload) : []), [state.result, state.payload])
  const status = empty ? 'empty' : state.result ? 'ready' : 'loading'
  return {
    horizon, setHorizon, refresh: () => setTick((n) => n + 1),
    ...state, result: empty ? null : state.result, status, loading: !empty && state.settledKey !== runKey, chartRows,
    warnings: req.warnings, historyDays: req.historyDays, request: req.payload,
  }
}
