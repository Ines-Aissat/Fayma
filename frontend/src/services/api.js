import axios from 'axios'
import { buildDemoScenario } from '../data/demoData'

const client = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000' })

// Future: POST /api/forecast with { initial_balance, min_threshold, horizon_days, transactions, planned_events }
// Response: { forecast, alerts, explanation, assumptions, metrics }
export const getForecast = (payload) => client.post('/api/forecast', payload).then((r) => r.data)

// Phase 1: no backend needed, returns the synthetic scenario.
export const loadDemoScenario = () => new Promise((res) => setTimeout(() => res(buildDemoScenario()), 700))
