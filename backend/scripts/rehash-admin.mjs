/**
 * rehash-admin.mjs — One-time script: rehash admin password with the updated
 * PBKDF2 iteration count (310,000).  Run once after upgrading crypto.js.
 *
 * Usage:  node scripts/rehash-admin.mjs
 */
import 'dotenv/config';
import { connectDb, getDb } from '../db/index.js';
import { hashPassword, randomHex } from '../lib/crypto.js';

await connectDb();
const db = getDb();

const email    = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

if (!email || !password) {
  console.error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env');
  process.exit(1);
}

const salt = randomHex(16);
const hash = await hashPassword(password, salt);
const result = await db.collection('users').updateOne(
  { email },
  { $set: { password_hash: hash, password_salt: salt } },
);

if (result.matchedCount === 0) {
  console.log('Admin user not found in database. It will be created on next server start.');
} else {
  console.log(`Admin password rehashed with 310,000 PBKDF2 iterations for: ${email}`);
}
process.exit(0);
