// Backend for House Costs. One function handles every /api/* route.
// Secrets (MONGODB_URI, JWT_SECRET) live only here, as Netlify environment variables.
import { MongoClient } from 'mongodb'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const { MONGODB_URI, JWT_SECRET, MONGODB_DB = 'housecosts' } = process.env
console.log("MONGODB_URI loaded:", !!MONGODB_URI);
console.log("JWT_SECRET loaded:", !!JWT_SECRET);
console.log("MONGODB_DB:", MONGODB_DB);

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10) // keeps login timing the same for unknown emails

let clientPromise
const db = async () => {
  clientPromise ||= new MongoClient(MONGODB_URI).connect()
  return (await clientPromise).db(MONGODB_DB)
}
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

const str = (v, n = 300) => String(v ?? '').slice(0, n)
const num = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n < 1e12 ? n : null }

// Validate one bill from the browser; returns a Mongo document or null.
function cleanBill(b) {
  if (!b || typeof b.id !== 'string' || !b.id || b.id.length > 40) return null
  const amount = num(b.amount), paid = num(b.paid || 0)
  if (amount === null || paid === null || !/^\d{4}-\d{2}-\d{2}$/.test(b.date || '')) return null
  return {
    _id: b.id, date: b.date, category: str(b.category, 60), vendor: str(b.vendor, 120), desc: str(b.desc),
    amount, status: ['Paid', 'Partial', 'Pending'].includes(b.status) ? b.status : 'Paid', paid,
    mode: str(b.mode, 30), billNo: str(b.billNo, 60), notes: str(b.notes, 500),
  }
}
const toBill = ({ _id, ...rest }) => ({ id: _id, ...rest })

function authed(req) {
  const m = /^Bearer (.+)$/.exec(req.headers.get('authorization') || '')
  if (!m) return null
  try { return jwt.verify(m[1], JWT_SECRET) } catch { return null }
}

async function login(req) {
  const { email = '', password = '' } = await req.json().catch(() => ({}))
  const users = (await db()).collection('users')
  const user = await users.findOne({ email: str(email, 200).trim().toLowerCase() })
  if (user?.lockUntil > Date.now()) return json({ error: 'Too many attempts. Try again in a few minutes.' }, 429)
  const ok = await bcrypt.compare(str(password, 200), user?.hash || DUMMY_HASH)
  if (!user || !ok) {
    if (user) {
      const fails = (user.fails || 0) + 1
      await users.updateOne({ _id: user._id }, { $set: fails >= 8 ? { fails: 0, lockUntil: Date.now() + 15 * 60000 } : { fails } })
    }
    return json({ error: 'Wrong email or password' }, 401)
  }
  await users.updateOne({ _id: user._id }, { $set: { fails: 0, lockUntil: 0 } })
  const token = jwt.sign({ sub: String(user._id), email: user.email }, JWT_SECRET, { expiresIn: '30d' })
  return json({ token, email: user.email })
}

export default async (req) => {
  if (!MONGODB_URI || !JWT_SECRET) return json({ error: 'Server is not configured. Set MONGODB_URI and JWT_SECRET.' }, 500)
  const path = new URL(req.url).pathname.replace(/^\/api/, '')
  try {
    if (path === '/login' && req.method === 'POST') return await login(req)
    if (!authed(req)) return json({ error: 'Not signed in' }, 401)
    const d = await db()

    if (path === '/data' && req.method === 'GET') {
      const [bills, s] = await Promise.all([d.collection('bills').find({}).toArray(), d.collection('settings').findOne({ _id: 'household' })])
      return json({ bills: bills.map(toBill), budget: s?.budget || 0, catBudgets: s?.catBudgets || {} })
    }
    if (path === '/bills' && req.method === 'PUT') {
      const { upsert = [], remove = [] } = await req.json()
      if (upsert.length > 2000 || remove.length > 2000) return json({ error: 'Too many bills in one request' }, 413)
      const docs = upsert.map(cleanBill)
      if (docs.includes(null)) return json({ error: 'A bill has invalid data (check date and amount)' }, 400)
      const ops = docs.map((doc) => ({ replaceOne: { filter: { _id: doc._id }, replacement: doc, upsert: true } }))
      if (remove.length) ops.push({ deleteMany: { filter: { _id: { $in: remove.map(String) } } } })
      if (ops.length) await d.collection('bills').bulkWrite(ops)
      return json({ ok: true })
    }
    if (path === '/settings' && req.method === 'PUT') {
      const { budget = 0, catBudgets = {} } = await req.json()
      const cb = {}
      for (const [k, v] of Object.entries(catBudgets)) { const n = num(v); if (n > 0) cb[str(k, 60)] = n }
      await d.collection('settings').updateOne({ _id: 'household' }, { $set: { budget: num(budget) || 0, catBudgets: cb } }, { upsert: true })
      return json({ ok: true })
    }
    return json({ error: 'Not found' }, 404)
  } catch (e) {
    console.error(e)
    return json({ error: 'Server error' }, 500)
  }
}

export const config = { path: '/api/*' }
