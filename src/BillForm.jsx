import { useState } from 'react'
import { Sheet } from './Dialogs'
import { CATS, MODES } from './constants'
import { today, uid } from './utils'

const blank = () => ({ date: today(), category: CATS[0], vendor: '', desc: '', amount: '', status: 'Paid', paid: '', mode: 'UPI', billNo: '', notes: '' })

export default function BillForm({ bill, vendors, onSave, onDelete, onClose }) {
  const [f, setF] = useState(bill ? { ...bill, paid: bill.status === 'Partial' ? bill.paid : '' } : blank())
  const [armed, setArmed] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const save = () => {
    const amount = parseFloat(f.amount)
    if (!f.date || isNaN(amount) || amount < 0) return
    const paid = f.status === 'Partial' ? Math.min(parseFloat(f.paid) || 0, amount) : 0
    onSave({ ...f, id: f.id || uid(), amount, paid, vendor: f.vendor.trim(), desc: f.desc.trim(), billNo: f.billNo.trim(), notes: f.notes.trim() })
    onClose()
  }
  const del = () => { if (!armed) return setArmed(true); onDelete(bill.id); onClose() }

  return (
    <Sheet onClose={onClose}>
      <h2 style={{ margin: '0 0 4px', fontSize: '1.15rem' }}>{bill ? '✏️ Edit bill' : '🧾 Add bill'}</h2>
      <div className="g2">
        <div><label htmlFor="iDate">Date</label><input id="iDate" type="date" value={f.date} onChange={set('date')} /></div>
        <div><label htmlFor="iCat">Category</label><select id="iCat" value={f.category} onChange={set('category')}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></div>
      </div>
      <label htmlFor="iVen">Vendor or person paid</label>
      <input id="iVen" list="vendors" autoComplete="off" value={f.vendor} onChange={set('vendor')} />
      <datalist id="vendors">{vendors.map((v) => <option key={v} value={v} />)}</datalist>
      <label htmlFor="iDesc">What was it for</label>
      <input id="iDesc" value={f.desc} onChange={set('desc')} />
      <div className="g2">
        <div><label htmlFor="iAmt">Bill amount (₹)</label><input id="iAmt" type="number" inputMode="decimal" min="0" step="any" value={f.amount} onChange={set('amount')} /></div>
        <div><label htmlFor="iSt">Payment status</label><select id="iSt" value={f.status} onChange={set('status')}><option>Paid</option><option>Partial</option><option>Pending</option></select></div>
      </div>
      {f.status === 'Partial' && (<><label htmlFor="iPaid">Paid so far (₹)</label><input id="iPaid" type="number" inputMode="decimal" min="0" step="any" value={f.paid} onChange={set('paid')} /></>)}
      <div className="g2">
        <div><label htmlFor="iMode">Payment mode</label><select id="iMode" value={f.mode} onChange={set('mode')}>{MODES.map((m) => <option key={m}>{m}</option>)}</select></div>
        <div><label htmlFor="iNo">Bill number</label><input id="iNo" value={f.billNo} onChange={set('billNo')} /></div>
      </div>
      <label htmlFor="iNote">Notes</label>
      <input id="iNote" value={f.notes} onChange={set('notes')} />
      <div className="acts">
        {bill && <button className="btn danger" onClick={del}>{armed ? 'Tap again to delete' : 'Delete'}</button>}
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn pri" onClick={save}>Save bill</button>
      </div>
    </Sheet>
  )
}
