import { CATS } from './constants'

export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const paidOf = (b) => (b.status === 'Paid' ? b.amount : b.status === 'Pending' ? 0 : Math.min(b.paid || 0, b.amount))

const HEAD = ['date', 'category', 'vendor', 'description', 'amount', 'status', 'paid', 'mode', 'bill_no', 'notes']
export const CSV_COLUMNS = HEAD.join(', ')
const cell = (v) => { v = String(v ?? ''); return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v }

export function toCsv(bills) {
  const rows = [...bills].sort((a, b) => (a.date < b.date ? -1 : 1)).map((b) =>
    [b.date, b.category, b.vendor, b.desc, b.amount, b.status, b.status === 'Partial' ? b.paid : '', b.mode, b.billNo, b.notes].map(cell).join(','))
  return [HEAD.join(','), ...rows].join('\n')
}

function parseRows(t) {
  const rows = []; let r = [], c = '', q = false
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++ } else q = false } else c += ch }
    else if (ch === '"') q = true
    else if (ch === ',') { r.push(c); c = '' }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; r.push(c); c = ''; rows.push(r); r = [] }
    else c += ch
  }
  if (c !== '' || r.length) { r.push(c); rows.push(r) }
  return rows
}

export function billsFromCsv(text) {
  const rows = parseRows(text)
  if (rows.length && rows[0][0].toLowerCase() === 'date') rows.shift()
  const out = []
  for (const r of rows) {
    const amount = parseFloat(String(r[4]).replace(/[₹,\s]/g, ''))
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r[0] || '') || isNaN(amount)) continue
    out.push({
      id: uid(), date: r[0], category: CATS.includes(r[1]) ? r[1] : 'Other', vendor: r[2] || '', desc: r[3] || '', amount,
      status: ['Paid', 'Partial', 'Pending'].includes(r[5]) ? r[5] : 'Paid', paid: parseFloat(r[6]) || 0, mode: r[7] || 'UPI', billNo: r[8] || '', notes: r[9] || '',
    })
  }
  return out
}
