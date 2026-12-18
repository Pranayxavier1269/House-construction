import { useState } from 'react'
import { api, setToken } from './api'

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    try {
      const { token } = await api('/login', { method: 'POST', body: { email, password: pw } })
      setToken(token); onLogin(token)
    } catch (e2) { setErr(e2.message === 'Failed to fetch' ? 'No connection.' : e2.message) }
    setBusy(false)
  }

  return (
    <div className="wrap">
      <header><div><h1>🏠 House Costs</h1><div className="sub">Sign in to see your bills</div></div></header>
      <form className="hero" onSubmit={submit}>
        <label htmlFor="em">Email</label>
        <input id="em" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="pw">Password</label>
        <input id="pw" type="password" autoComplete="current-password" required value={pw} onChange={(e) => setPw(e.target.value)} />
        {err && <div className="warn" role="alert" style={{ marginTop: 10 }}>{err}</div>}
        <div className="acts"><button className="btn pri" disabled={busy}>{busy ? 'Signing in…' : '🔐 Sign in'}</button></div>
      </form>
    </div>
  )
}
