import { useEffect, useRef, useState } from 'react'
import { CATS } from './constants'
import { billsFromCsv, CSV_COLUMNS, toCsv } from './utils'

// Native <dialog> wrapper: opens as a sheet when mounted.
export function Sheet({ onClose, children }) {
  const ref = useRef(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} onClose={onClose}>{children}</dialog>
}

export function BudgetDialog({ budget, catBudgets, onSave, onClose }) {
  const [total, setTotal] = useState(budget || '')
  const [cats, setCats] = useState(catBudgets)
  const save = () => {
    const cb = {}
    CATS.forEach((c) => { const v = parseFloat(cats[c]); if (v > 0) cb[c] = v })
    onSave(parseFloat(total) || 0, cb); onClose()
  }
  return (
    <Sheet onClose={onClose}>
      <h2 style={{ margin: '0 0 4px', fontSize: '1.15rem' }}>🎯 Budget</h2>
      <p className="note">Set a total and, if you like, a limit per category. You will see a warning when a limit is crossed.</p>
      <label htmlFor="bTotal">Total budget (₹)</label>
      <input id="bTotal" type="number" inputMode="decimal" min="0" step="any" value={total} onChange={(e) => setTotal(e.target.value)} />
      <div className="g2">
        {CATS.map((c) => (
          <div key={c}>
            <label htmlFor={'cb-' + c}>{c}</label>
            <input id={'cb-' + c} type="number" inputMode="decimal" min="0" step="any" value={cats[c] || ''} onChange={(e) => setCats({ ...cats, [c]: e.target.value })} />
          </div>
        ))}
      </div>
      <div className="acts">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn pri" onClick={save}>Save budget</button>
      </div>
    </Sheet>
  )
}

export function BackupDialog({ state, setState, onClose }) {
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')
  const ref = useRef(null)
  const copy = async () => {
    ref.current.select()
    try { await navigator.clipboard.writeText(text); setMsg('Copied.') } catch { setMsg('Text is selected. Press and hold to copy.') }
  }
  const doImport = () => {
    const t = text.trim()
    if (!t) return setMsg('Paste a CSV or JSON backup first.')
    if (t[0] === '{') {
      try {
        const p = JSON.parse(t); if (!Array.isArray(p.bills)) throw new Error()
        setState({ bills: p.bills, budget: p.budget || 0, catBudgets: p.catBudgets || {} }); setMsg(`Restored ${p.bills.length} bills.`)
      } catch { setMsg('That JSON could not be read. Check you pasted the whole backup.') }
      return
    }
    const add = billsFromCsv(t)
    if (!add.length) return setMsg(`No rows imported. Use the columns: ${CSV_COLUMNS}, with dates as YYYY-MM-DD.`)
    setState((s) => ({ ...s, bills: [...s.bills, ...add] })); setMsg(`Added ${add.length} bills.`)
  }
  return (
    <Sheet onClose={onClose}>
      <h2 style={{ margin: '0 0 4px', fontSize: '1.15rem' }}>💾 Backup and import</h2>
      <p className="note">Show your data as text, copy it somewhere safe, and paste it back here any time. CSV imports add to your bills; a JSON backup replaces everything.</p>
      <div className="tools">
        <button className="btn" onClick={() => { setText(JSON.stringify(state)); setMsg('JSON backup ready.') }}>Show JSON backup</button>
        <button className="btn" onClick={() => { setText(toCsv(state.bills)); setMsg('CSV ready. Paste it into Excel or Sheets.') }}>Show CSV</button>
        <button className="btn" onClick={copy}>Copy</button>
      </div>
      <textarea ref={ref} value={text} onChange={(e) => setText(e.target.value)} spellCheck="false" aria-label="Backup text" placeholder="Paste a CSV or JSON backup here, then tap Import" />
      <div className="note" role="status">{msg}</div>
      <div className="acts">
        <button className="btn" onClick={onClose}>Close</button>
        <button className="btn pri" onClick={doImport}>Import pasted text</button>
      </div>
    </Sheet>
  )
}
