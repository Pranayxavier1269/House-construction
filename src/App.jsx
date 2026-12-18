import { useEffect, useMemo, useState } from 'react'
import { useStore } from './useStore'
import { CATS, EMO, MONTHS, STATUS_LABEL } from './constants'
import { inr, paidOf } from './utils'
import BillForm from './BillForm'
import { BackupDialog, BudgetDialog } from './Dialogs'

const TABS = [['bills', '🧾 Bills'], ['cats', '🧱 Categories'], ['vend', '👷 Vendors'], ['mon', '📅 Months']]
const sum = (list, fn = (b) => b.amount) => list.reduce((a, b) => a + fn(b), 0)
const group = (list, key) => list.reduce((m, b) => { (m[key(b)] ||= []).push(b); return m }, {})

function Hero({ bills, budget }) {
  const tot = sum(bills), paid = sum(bills, paidOf)
  const left = budget - tot, over = budget > 0 && tot > budget, p = budget ? Math.min(100, (tot / budget) * 100) : 0
  return (
    <section className="hero">
      <div className="sub">💰 Total spent</div>
      <div className="big">{inr(tot)}</div>
      {budget > 0 ? (<>
        <div className={'bar' + (over ? ' over' : '')} role="img" aria-label={`${Math.round(p)} percent of budget used`}><i style={{ width: p + '%' }} /></div>
        <div className="flex" style={{ marginTop: 6 }}><span className="sub">Budget {inr(budget)}</span><span className={over ? 'warn' : 'sub'}>{over ? `Over by ${inr(-left)}` : `${inr(left)} left`}</span></div>
      </>) : <div className="sub" style={{ marginTop: 6 }}>Set a total budget to see how much is left.</div>}
      <div className="stats">
        <div className="stat"><div className="l">✅ Paid</div><div className="v">{inr(paid)}</div></div>
        <div className="stat"><div className="l">⏳ Still to pay</div><div className="v">{inr(tot - paid)}</div></div>
        <div className="stat"><div className="l">🧾 Bills</div><div className="v">{bills.length}</div></div>
      </div>1
    </section>
  )
}

function BillsView({ list, hasAny, onOpen }) {
  if (!list.length) return <div className="empty">{hasAny ? 'No bills match your search. Clear it to see more.' : 'No bills yet. Tap “+ Add bill” to enter your first one.'}</div>
  return (<>
    <div className="note">{list.length} bills · {inr(sum(list))}</div>
    {list.map((b) => {
      const owe = b.amount - paidOf(b)
      return (
        <button key={b.id} className="row" onClick={() => onOpen(b.id)}>
          <div>
            <div className="t">{EMO[b.category] || '📦'} {b.desc || b.category}</div>
            <div className="m">{b.vendor || 'No vendor'} · {b.category}</div>
            <div className="m">{b.date}{b.billNo ? ` · Bill ${b.billNo}` : ''} · {b.mode}</div>
          </div>
          <div className="r">
            <div className="t">{inr(b.amount)}</div>
            <span className={'chip ' + b.status}>{STATUS_LABEL[b.status]}</span>
            {owe > 0 && <div className="m">Owe {inr(owe)}</div>}
          </div>
        </button>
      )
    })}
  </>)
}

function CatsView({ list, catBudgets }) {
  const g = group(list, (b) => b.category)
  const keys = Object.keys(g).sort((a, b) => sum(g[b]) - sum(g[a]))
  if (!keys.length) return <div className="empty">Add bills to see spending by category.</div>
  const mx = Math.max(...keys.map((k) => Math.max(sum(g[k]), catBudgets[k] || 0)))
  return keys.map((k) => {
    const t = sum(g[k]), bd = catBudgets[k] || 0, over = bd && t > bd
    return (
      <div className="card" key={k}>
        <div className="flex"><b>{EMO[k] || '📦'} {k}</b><span>{inr(t)}</span></div>
        <div className={'bar' + (over ? ' over' : '')}><i style={{ width: (t / mx) * 100 + '%' }} /></div>
        {bd > 0 && <div className="flex" style={{ marginTop: 6 }}><span className="sub">Limit {inr(bd)}</span>{over ? <span className="warn">Over by {inr(t - bd)}</span> : <span className="sub">{inr(bd - t)} left</span>}</div>}
      </div>
    )
  })
}

function VendView({ list }) {
  const g = group(list, (b) => b.vendor || 'No vendor')
  const owe = (k) => sum(g[k]) - sum(g[k], paidOf)
  const keys = Object.keys(g).sort((a, b) => owe(b) - owe(a) || sum(g[b]) - sum(g[a]))
  if (!keys.length) return <div className="empty">Add bills to see what you owe each vendor.</div>
  return keys.map((k) => (
    <div className="card" key={k}>
      <div className="flex"><b>👷 {k}</b><span>{inr(sum(g[k]))}</span></div>
      <div className="flex"><span className="sub">{g[k].length} bills · paid {inr(sum(g[k], paidOf))}</span>{owe(k) > 0 ? <span className="warn">Owe {inr(owe(k))}</span> : <span className="sub">Settled</span>}</div>
    </div>
  ))
}

function MonView({ list }) {
  const g = group(list, (b) => b.date.slice(0, 7))
  const keys = Object.keys(g).sort()
  if (!keys.length) return <div className="empty">Add bills to see month-by-month spending.</div>
  const mx = Math.max(...keys.map((k) => sum(g[k])))
  const short = (n) => (n >= 100000 ? (n / 100000).toFixed(1) + 'L' : Math.round(n / 1000) + 'k')
  return (<>
    <div className="card"><div className="cols">
      {keys.map((k) => (<div className="col" key={k}><span>{short(sum(g[k]))}</span><i style={{ height: Math.max(2, (sum(g[k]) / mx) * 100) }} /><span>{MONTHS[+k.slice(5, 7) - 1]} {k.slice(2, 4)}</span></div>))}
    </div></div>
    {[...keys].reverse().map((k) => <div className="card flex" key={k}><span>📅 {MONTHS[+k.slice(5, 7) - 1]} {k.slice(0, 4)}</span><b>{inr(sum(g[k]))}</b></div>)}
  </>)
}

export default function App({ onSignOut }) {
  const [s, setS, sync] = useStore(onSignOut)
  const [tab, setTab] = useState('bills')
  const [q, setQ] = useState('')
  const [dlg, setDlg] = useState(null) // 'form' | 'budget' | 'backup'
  const [editId, setEditId] = useState(null)
  const [theme, setTheme] = useState('')

  useEffect(() => { if (theme) document.documentElement.dataset.theme = theme }, [theme])
  const toggleTheme = () => {
    const dark = theme ? theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches
    setTheme(dark ? 'light' : 'dark')
  }

  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return s.bills
      .filter((b) => !t || b.category.toLowerCase().includes(t))
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
  }, [s.bills, q])
  const vendors = useMemo(() => [...new Set(s.bills.map((b) => b.vendor).filter(Boolean))], [s.bills])

  const open = (id = null) => { setEditId(id); setDlg('form') }
  const saveBill = (bill) => setS((p) => ({ ...p, bills: p.bills.some((b) => b.id === bill.id) ? p.bills.map((b) => (b.id === bill.id ? bill : b)) : [...p.bills, bill] }))
  const deleteBill = (id) => setS((p) => ({ ...p, bills: p.bills.filter((b) => b.id !== id) }))

  return (<>
    <div className="wrap">
      <header>
        <div><h1>🏠 House Costs</h1><div className="sub">Every bill, every rupee</div></div>
        <div className="tools">
          <button className="btn" onClick={() => setDlg('budget')}>🎯 Budget</button>
          <button className="btn" onClick={() => setDlg('backup')}>💾 Backup</button>
          <button className="btn" onClick={toggleTheme} aria-label="Switch light or dark">🌓</button>
          <button className="btn" onClick={onSignOut} aria-label="Sign out">🚪</button>
        </div>
      </header>

      {sync.status === 'loading' && <div className="note">Loading your bills…</div>}
      {sync.error && <div className="card warn" role="alert">{sync.error}</div>}
      <Hero bills={s.bills} budget={s.budget} />

      <div className="tabs" role="tablist">
        {TABS.map(([id, label]) => <button key={id} className="tab" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}
      </div>
      <div id="view">
        {tab === 'bills' && <BillsView list={list} hasAny={s.bills.length > 0} onOpen={open} />}
        {tab === 'cats' && <CatsView list={list} catBudgets={s.catBudgets} />}
        {tab === 'vend' && <VendView list={list} />}
        {tab === 'mon' && <MonView list={list} />}
      </div>
    </div>

    <div className="dock">
      <input type="search" list="cat-list" value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 Search by category" aria-label="Search by category" />
      <datalist id="cat-list">{CATS.map((c) => <option key={c} value={c} />)}</datalist>
      <button className="btn pri" onClick={() => open()}>+ Add bill</button>
    </div>

    {dlg === 'form' && <BillForm bill={s.bills.find((b) => b.id === editId)} vendors={vendors} onSave={saveBill} onDelete={deleteBill} onClose={() => setDlg(null)} />}
    {dlg === 'budget' && <BudgetDialog budget={s.budget} catBudgets={s.catBudgets} onSave={(budget, catBudgets) => setS((p) => ({ ...p, budget, catBudgets }))} onClose={() => setDlg(null)} />}
    {dlg === 'backup' && <BackupDialog state={s} setState={setS} onClose={() => setDlg(null)} />}
  </>)
}
