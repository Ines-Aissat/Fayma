// Normalise un nom de colonne : minuscules, sans accents, sans caractères spéciaux
const cleanHeader = (h = '') =>
  String(h)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, '_')

const SYNONYMS = {
  date: ['date', 'jour', 'dt', 'date_operation', 'created_at', 'day', 'تاريخ'],
  label: ['label', 'libelle', 'description', 'motif', 'designation', 'note', 'client', 'fournisseur', 'البيان'],
  amount: ['amount', 'montant', 'total', 'somme', 'valeur', 'ttc', 'prix', 'المبلغ'],
  type: ['type', 'sens', 'nature', 'direction', 'categorie', 'النوع'],
  debit: ['debit', 'sortie', 'depense', 'expense', 'out', 'سحب'],
  credit: ['credit', 'entree', 'recette', 'income', 'vente', 'in', 'ايداع'],
}

// 1) Auto-mapping des colonnes à partir des en-têtes du CSV
export function autoMapColumns(headers = []) {
  const mapping = { date: '', label: '', amount: '', type: '', debit: '', credit: '' }
  const cleaned = headers.map((h) => ({ raw: h, norm: cleanHeader(h) }))

  for (const [field, keywords] of Object.entries(SYNONYMS)) {
    const exact = cleaned.find((c) => keywords.includes(c.norm))
    const partial = cleaned.find((c) => keywords.some((k) => c.norm.includes(k)))
    const match = exact || partial
    if (match) mapping[field] = match.raw
  }
  return mapping
}

// 2) Normalisation des valeurs individuelles
export function normalizeDate(val) {
  if (!val) return null
  const s = String(val).trim()
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10) // YYYY-MM-DD

  const dmy = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/)
  if (dmy) {
    const [, d, m, y] = dmy
    const year = y.length === 2 ? `20${y}` : y
    return `${year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
  }
  const parsed = new Date(s)
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString().slice(0, 10)
}

export function normalizeAmount(val) {
  if (typeof val === 'number') return val
  if (!val) return NaN
  let s = String(val).replace(/[^\d,.-]/g, '').trim()
  // Si format français "12 500,50" -> "12500.50"
  if (s.includes(',') && !s.includes('.')) s = s.replace(',', '.')
  else if (s.includes(',') && s.includes('.')) s = s.replace(/,/g, '')
  return Number.parseFloat(s)
}

export function normalizeType(rawType, rawAmount) {
  const s = cleanHeader(rawType)
  if (['income', 'recette', 'entree', 'vente', 'credit', 'plus', 'ايداع'].some((k) => s.includes(k))) return 'income'
  if (['expense', 'depense', 'sortie', 'achat', 'debit', 'moins', 'سحب'].some((k) => s.includes(k))) return 'expense'
  return rawAmount < 0 ? 'expense' : 'income'
}

// 3) Transformation complète des lignes brutes vers le format Fayma
export function normalizeTransactions(rows = [], mapping) {
  const valid = []
  const errors = []

  rows.forEach((row, index) => {
    const date = normalizeDate(row[mapping.date])
    const label = String(row[mapping.label] ?? '').trim() || 'Transaction importée'

    let num = NaN
    let type = 'income'

    if (mapping.amount && row[mapping.amount] !== undefined && row[mapping.amount] !== '') {
      num = normalizeAmount(row[mapping.amount])
      type = normalizeType(row[mapping.type], num)
    } else if (mapping.debit || mapping.credit) {
      const credit = normalizeAmount(row[mapping.credit])
      const debit = normalizeAmount(row[mapping.debit])
      if (!Number.isNaN(credit) && credit > 0) {
        num = credit
        type = 'income'
      } else if (!Number.isNaN(debit) && debit > 0) {
        num = debit
        type = 'expense'
      }
    }

    const amount = Math.abs(num)
    if (!date || Number.isNaN(amount) || amount === 0) {
      errors.push({ row: index + 1, raw: row })
    } else {
      valid.push({ date, type, amount, label })
    }
  })

  return { valid, errors }
}