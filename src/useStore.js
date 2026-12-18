import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'

const empty = { bills: [], budget: 0, catBudgets: {} }

// Same shape as before: [state, setState, sync]. setState accepts a function.
// The screen updates at once; only the changed bills are then sent to the server.
// Other phones pick up changes within ~20 seconds, or when you switch back to the app.
export function useStore(onUnauthorized) {
  const [state, setLocal] = useState(empty)
  const [sync, setSync] = useState({ status: 'loading', error: '' })
  const ref = useRef(empty)
  const pending = useRef(0)

  const problem = useCallback((e) => {
    if (e.status === 401) return onUnauthorized()
    const msg = e.message === 'Failed to fetch' ? 'No connection. Your last change may not have saved.' : e.message
    setSync((s) => ({ status: s.status === 'loading' ? 'error' : s.status, error: msg }))
  }, [onUnauthorized])

  const load = useCallback(async () => {
    if (pending.current > 0) return
    try {
      const d = await api('/data')
      if (pending.current > 0) return
      ref.current = d; setLocal(d); setSync({ status: 'ready', error: '' })
    } catch (e) { problem(e) }
  }, [problem])

  useEffect(() => {
    load()
    const t = setInterval(load, 20000)
    const onVis = () => { if (document.visibilityState === 'visible') load() }
    document.addEventListener('visibilitychange', onVis)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis) }
  }, [load])

  const setState = useCallback(async (upd) => {
    const prev = ref.current
    const next = typeof upd === 'function' ? upd(prev) : upd
    ref.current = next; setLocal(next)

    const before = new Map(prev.bills.map((b) => [b.id, JSON.stringify(b)]))
    const keep = new Set(next.bills.map((b) => b.id))
    const upsert = next.bills.filter((b) => before.get(b.id) !== JSON.stringify(b))
    const remove = prev.bills.filter((b) => !keep.has(b.id)).map((b) => b.id)
    const settingsChanged = prev.budget !== next.budget || JSON.stringify(prev.catBudgets) !== JSON.stringify(next.catBudgets)

    pending.current++
    try {
      if (upsert.length || remove.length) await api('/bills', { method: 'PUT', body: { upsert, remove } })
      if (settingsChanged) await api('/settings', { method: 'PUT', body: { budget: next.budget, catBudgets: next.catBudgets } })
      setSync((s) => ({ ...s, error: '' }))
    } catch (e) {
      problem(e)
      pending.current--
      return load() // show what the server really has
    }
    pending.current--
  }, [problem, load])

  return [state, setState, sync]
}
