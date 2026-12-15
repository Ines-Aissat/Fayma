import { effectiveDate, addDaysISO } from './finance'

// Backend values for the optional `recurrence` field.
export const RECURRENCES = ['none', 'weekly', 'monthly', 'quarterly', 'yearly']
const STEP_MONTHS = { monthly: 1, quarterly: 3, yearly: 12 }

const fmt = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`

// Adds months to a 'YYYY-MM-DD' date and clamps to the last day of the target month
// (31 Jan + 1 month = 28/29 Feb, 31 Mar + 1 month = 30 Apr).
export function addMonthsClamped(iso, n) {
  const [y, m, d] = iso.split('-').map(Number)
  const total = m - 1 + n
  const ny = y + Math.floor(total / 12), nm = ((total % 12) + 12) % 12
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate()
  return fmt(ny, nm + 1, Math.min(d, last))
}

// Turns stored events (one per series) into concrete occurrences inside [horizonStart, horizonEnd].
// Each occurrence is a copy of the event with its own `date`, plus `eventId` and `occurrence` (0 = first).
// Repetition stops at min(horizonEnd, event.end_date). A delayed event starts from its simulated date.
export function expandRecurringEvents(events, horizonStart, horizonEnd) {
  const out = []
  for (const e of events) {
    const start = effectiveDate(e)
    const rec = RECURRENCES.includes(e.recurrence) ? e.recurrence : 'none'
    const push = (date, i) => out.push({ ...e, date, simulatedDate: null, eventId: e.id, occurrence: i })
    if (rec === 'none') { if (start >= horizonStart && start <= horizonEnd) push(start, 0); continue }
    const end = e.end_date && e.end_date < horizonEnd ? e.end_date : horizonEnd
    for (let i = 0; i < 5000; i++) { // each date is computed from the first date, so month-end clamping never drifts
      const date = rec === 'weekly' ? addDaysISO(start, 7 * i) : addMonthsClamped(start, STEP_MONTHS[rec] * i)
      if (date > end) break
      if (date >= horizonStart) push(date, i)
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date))
}
