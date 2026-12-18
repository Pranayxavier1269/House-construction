// Create a login, or reset its password:  npm run create-user -- email password
import { MongoClient } from 'mongodb'
import bcrypt from 'bcryptjs'

const [email, password] = process.argv.slice(2)
if (!email || !password || password.length < 8) {
  console.error('Usage: npm run create-user -- email password   (password: 8+ characters)')
  process.exit(1)
}
const client = await new MongoClient(process.env.MONGODB_URI).connect()
const users = client.db(process.env.MONGODB_DB || 'housecosts').collection('users')
await users.createIndex({ email: 1 }, { unique: true })
await users.updateOne(
  { email: email.trim().toLowerCase() },
  { $set: { hash: await bcrypt.hash(password, 12), fails: 0, lockUntil: 0 }, $setOnInsert: { createdAt: new Date() } },
  { upsert: true },
)
console.log('Saved login for', email.trim().toLowerCase())
await client.close()
