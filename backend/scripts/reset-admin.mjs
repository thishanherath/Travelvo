/**
 * reset-admin.mjs — Remove all existing admin accounts and create a fresh one
 * from ADMIN_EMAIL / ADMIN_PASSWORD in .env.
 *
 * Usage:  node scripts/reset-admin.mjs
 */
import 'dotenv/config';
import { connectDb, getDb, nextId } from '../db/index.js';
import { hashPassword, randomHex } from '../lib/crypto.js';

await connectDb();
const db = getDb();

const email    = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!email || !password) {
  console.error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env');
  process.exit(1);
}

// 1. Remove ALL existing admin users (and their refresh tokens).
const existing = await db.collection('users').find({ role: 'admin' }).toArray();
for (const u of existing) {
  await db.collection('refresh_tokens').deleteMany({ user_id: u.id });
  await db.collection('users').deleteOne({ id: u.id });
  console.log(`Removed old admin: ${u.email}`);
}

// 2. Create the new admin.
const salt = randomHex(16);
const hash = await hashPassword(password, salt);
const now  = new Date().toISOString();
const id   = await nextId('users');

await db.collection('users').insertOne({
  id,
  name: 'Admin',
  email,
  password_hash: hash,
  password_salt: salt,
  role: 'admin',
  status: 'active',
  avatar_url: null,
  bio: 'Platform administrator',
  created_at: now,
  updated_at: now,
});

console.log(`New admin created — email: ${email}`);
process.exit(0);
