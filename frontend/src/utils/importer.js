// CSV / XLSX reading and row validation for the import wizard.
export function parseCSV(text) {
  text = text.replace(/^\uFEFF/, '')
  const first = text.split(/\r?\n/)[0] || ''
  const delim = [';', '\t', ','].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0]
  const rows = []; let row = [], cur = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++ } else q = false } else cur += c }
    else if (c === '"') q = true
    else if (c === delim) { row.push(cur); cur = '' }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; rows.push(row); row = [] }
    else cur += c
  }
  if (cur || row.length) { row.push(cur); rows.push(row) }
  return rows.filter((r) => r.some((c) => String(c).trim() !== ''))
}


export async function readFile(file) {
  const ext = file.name.split('.').pop().toLowerCase()
  if (ext === 'csv' || ext === 'txt') return parseCSV(await file.text())
  if (ext === 'xlsx' || ext === 'xls') {
    const XLSX = await import('xlsx') // loaded only when needed
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true })
    return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '', blankrows: false })
  }
  throw new Error('format')
}

const iso = (y, m, d) => {
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? dt.toISOString().slice(0, 10) : null
}
export function parseDate(v) {
  if (v instanceof Date) { if (isNaN(v)) return null; const x = new Date(v.getTime() + 12 * 3600e3); return iso(x.getFullYear(), x.getMonth() + 1, x.getDate()) }
  if (typeof v === 'number') return v > 20000 && v < 80000 ? new Date(Math.round((v - 25569) * 86400e3)).toISOString().slice(0, 10) : null
  const s = String(v ?? '').trim()
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return iso(+m[1], +m[2], +m[3])
  m = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})/); if (m) return iso(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1])
  return null
}
export function parseAmount(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  let s = String(v ?? '').replace(/[\s\u00a0\u202f]/g, '').replace(/DZD|DA/gi, '')
  if (!s) return null
  if (s.includes(',') && s.includes('.')) { const dec = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.'; s = s.split(dec === ',' ? '.' : ',').join('').replace(dec, '.') }
  else if (s.includes(',')) s = /,\d{1,2}$/.test(s) ? s.replace(',', '.') : s.replace(/,/g, '')
  const n = Number(s); return Number.isFinite(n) ? n : null
}
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
export function parseType(v) {
  const s = norm(v); if (!s) return null
  if (/^\+|income|entree|recette|vente|credit|revenu|encaiss|إيراد|دخل/.test(s)) return 'income'
  if (/^-|expense|sortie|depense|achat|debit|charge|paiement|decaiss|مصروف|نفقة/.test(s)) return 'expense'
  return null
}

const guesses = {
  date: /date|jour|dt|created|تاريخ/i,
  label: /desc|label|libell|design|article|intitul|motif|nom|client|fournisseur|وصف|البيان/i,
  amount: /montant|amount|total|somme|prix|valeur|ttc|مبلغ/i,
  type: /type|sens|nature|direction|نوع/i,
  category: /cat|فئة/i,
  debit: /debit|sortie|depense|decaissement|سحب/i,
  credit: /credit|entree|recette|encaissement|ايداع/i,
}

export function guessMapping(headers) {
  const used = new Set(), map = {}
  Object.entries(guesses).forEach(([k, re]) => {
    const i = headers.findIndex((h, idx) => !used.has(idx) && re.test(norm(h)))
    map[k] = i >= 0 ? String(i) : ''
    if (i >= 0) used.add(i)
  })
  return map
}

// Returns { ok, errors:[translation keys], tx } for one raw row.
export function validateRow(r, map, catLookup = {}) {
  const get = (k) => (!map[k] && map[k] !== 0 ? undefined : r[+map[k]])
  const errors = []
  const date = parseDate(get('date'))
  const label = String(get('label') ?? '').trim()

  let amount = parseAmount(get('amount'))
  const rawType = map.type === '' ? '' : String(get('type') ?? '').trim()
  let type = rawType ? parseType(rawType) : null

  // Fallback si pas de colonne "Montant" unique mais Débit / Crédit séparés
  if (amount === null && (map.debit !== '' || map.credit !== '')) {
    const credit = parseAmount(get('credit'))
    const debit = parseAmount(get('debit'))
    if (credit && credit > 0) { amount = credit; type = type || 'income' }
    else if (debit && debit > 0) { amount = debit; type = type || 'expense' }
  }

  if (!date) errors.push('errDate')
  if (amount === null || amount === 0) errors.push('errAmount')
  if (!label) errors.push('errLabel')
  if (rawType && !type) errors.push('errType')
  if (!rawType && !type && amount) type = amount < 0 ? 'expense' : 'income'

  const category = catLookup[norm(get('category'))] || 'other'
  return {
    ok: !errors.length,
    errors,
    tx: errors.length ? null : { date, label, amount: Math.abs(amount), type, category, notes: '' },
  }
}
export const normalize = norm
