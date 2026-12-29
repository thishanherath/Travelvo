// MongoDB connection, indexes, starter data and GridFS file storage.
import { MongoClient, GridFSBucket } from 'mongodb';
import { Readable } from 'node:stream';
import { categories, provinces, districts, destinations, articles } from './seed/index.js';
import { hashPassword, randomHex } from '../lib/crypto.js';

let client = null;
let db = null;
let fileStore = null;
let connecting = null;
const now = () => new Date().toISOString();

export async function connectDb({ uri = process.env.MONGODB_URI, dbName = process.env.MONGODB_DB || 'lankaexplore' } = {}) {
  if (db) return db;
  if (!uri || !String(uri).trim()) {
    throw new Error('MONGODB_URI is missing. Add your MongoDB connection string to backend/.env (see backend/.env.example).');
  }
  if (!connecting) {
    connecting = (async () => {
      client = new MongoClient(String(uri).trim(), atlasClientOptions());
      try {
        await client.connect();
      } catch (err) {
        await client.close().catch(() => {});
        client = null;
        throw new Error(atlasHelp(err));
      }
      db = client.db(dbName || 'lankaexplore');
      await ensureIndexes(db);
      await seedIfNeeded(db);
      await ensureCounters(db);
      await ensureAdmin(db);
      fileStore = createFileStore(db);
      return db;
    })().catch((err) => {
      connecting = null;
      throw err;
    });
  }
  return connecting;
}

// Connection settings tuned for MongoDB Atlas (including the free M0 tier).
function atlasClientOptions() {
  return {
    appName: 'LankaExplore',
    retryWrites: true,
    w: 'majority',
    maxPoolSize: 10,
    minPoolSize: 0,
    maxIdleTimeMS: 60000,
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    heartbeatFrequencyMS: 10000
  };
}

// Turn common Atlas connection errors into clear, actionable messages.
function atlasHelp(err) {
  const msg = String(err?.message || err);
  if (/bad auth|authentication failed/i.test(msg)) {
    return `Atlas login failed. Check the database user name and password in MONGODB_URI (backend/.env). Original error: ${msg}`;
  }
  if (/ENOTFOUND|querySrv|ETIMEOUT|Server selection timed out|getaddrinfo/i.test(msg)) {
    return `Cannot reach MongoDB Atlas. Check your internet connection and add your current IP address in Atlas > Network Access (or allow 0.0.0.0/0 for testing). Original error: ${msg}`;
  }
  if (/Invalid scheme|must be a string|mongodb:\+srv/i.test(msg)) {
    return 'MONGODB_URI is not valid. Copy the full mongodb+srv:// connection string from Atlas > Database > Connect > Drivers into backend/.env.';
  }
  return msg;
}

export function getDb() {
  if (!db) throw new Error('Database is not connected.');
  return db;
}

export function getFiles() {
  if (!fileStore) throw new Error('File storage is not connected.');
  return fileStore;
}

export async function closeDb() {
  if (client) await client.close();
  client = null;
  db = null;
  fileStore = null;
  connecting = null;
}

export async function nextId(name) {
  const database = getDb();
  const doc = await database.collection('counters').findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  return doc.seq;
}

export const runResult = (lastId = 0, changes = 1) => ({ meta: { last_row_id: lastId, changes } });

export function createFileStore(database) {
  const bucket = new GridFSBucket(database, { bucketName: 'uploads' });
  return {
    async put(key, bytes, opts = {}) {
      await new Promise((resolve, reject) => {
        const upload = bucket.openUploadStream(key, { metadata: { contentType: opts.httpMetadata?.contentType || 'application/octet-stream' } });
        upload.on('finish', resolve);
        upload.on('error', reject);
        upload.end(Buffer.from(bytes));
      });
    },
    async get(key) {
      const file = await database.collection('uploads.files').findOne({ filename: key });
      if (!file) return null;
      return { body: Readable.toWeb(bucket.openDownloadStream(file._id)) };
    },
    async delete(key) {
      const file = await database.collection('uploads.files').findOne({ filename: key });
      if (file) await bucket.delete(file._id);
    }
  };
}

async function ensureIndexes(database) {
  await Promise.all([
    database.collection('users').createIndex({ email: 1 }, { unique: true }),
    database.collection('users').createIndex({ id: 1 }, { unique: true }),
    // Refresh token store (replaces the old sessions collection).
    database.collection('refresh_tokens').createIndex({ jti_hash: 1 }, { unique: true }),
    database.collection('refresh_tokens').createIndex({ user_id: 1 }),
    // TTL: MongoDB auto-deletes expired refresh tokens and rate-limit rows.
    database.collection('refresh_tokens').createIndex({ expires_at_date: 1 }, { expireAfterSeconds: 0 }),
    database.collection('rate_limits').createIndex({ expire_at: 1 }, { expireAfterSeconds: 0 }),
    database.collection('categories').createIndex({ slug: 1 }, { unique: true }),
    database.collection('provinces').createIndex({ slug: 1 }, { unique: true }),
    database.collection('districts').createIndex({ slug: 1 }, { unique: true }),
    database.collection('destinations').createIndex({ slug: 1 }, { unique: true }),
    database.collection('destinations').createIndex({ category_id: 1 }),
    database.collection('destinations').createIndex({ district_id: 1 }),
    database.collection('reviews').createIndex({ destination_id: 1, user_id: 1 }, { unique: true }),
    database.collection('reviews').createIndex({ status: 1 }),
    database.collection('wishlists').createIndex({ user_id: 1, destination_id: 1 }, { unique: true }),
    database.collection('trips').createIndex({ user_id: 1 }),
    database.collection('trip_days').createIndex({ trip_id: 1, day_number: 1 }, { unique: true }),
    database.collection('trip_items').createIndex({ trip_day_id: 1, position: 1 }),
    database.collection('travel_articles').createIndex({ slug: 1 }, { unique: true }),
    database.collection('uploaded_images').createIndex({ id: 1 }, { unique: true })
  ]);
}

async function seedIfNeeded(database) {
  const seeded = await database.collection('meta').findOne({ key: 'seed_version' });
  if (seeded) return;
  const ts = now();
  const categoryIds = new Map();
  for (const c of categories) {
    const existing = await database.collection('categories').findOne({ slug: c.slug });
    if (existing) { categoryIds.set(c.slug, existing.id); continue; }
    const id = await nextId('categories');
    await database.collection('categories').insertOne({
      id, slug: c.slug, name: c.name, tagline: c.tagline, description: '', icon: c.icon,
      image_url: c.image, sort_order: c.sort, created_at: ts, updated_at: ts
    });
    categoryIds.set(c.slug, id);
  }
  const provinceIds = new Map();
  for (const p of provinces) {
    const existing = await database.collection('provinces').findOne({ slug: p.slug });
    if (existing) { provinceIds.set(p.slug, existing.id); continue; }
    const id = await nextId('provinces');
    await database.collection('provinces').insertOne({ id, slug: p.slug, name: p.name });
    provinceIds.set(p.slug, id);
  }
  const districtIds = new Map();
  for (const d of districts) {
    const existing = await database.collection('districts').findOne({ slug: d.slug });
    if (existing) { districtIds.set(d.slug, existing.id); continue; }
    const id = await nextId('districts');
    await database.collection('districts').insertOne({ id, slug: d.slug, name: d.name, province_id: provinceIds.get(d.province) });
    districtIds.set(d.slug, id);
  }
  for (const d of destinations) {
    if (await database.collection('destinations').findOne({ slug: d.slug })) continue;
    const id = await nextId('destinations');
    await database.collection('destinations').insertOne({
      id, slug: d.slug, name: d.name, category_id: categoryIds.get(d.category), district_id: districtIds.get(d.district),
      tagline: d.tagline || '', short_description: d.short, description: d.description, history: d.history || '', culture: d.culture || '',
      attractions: JSON.stringify(d.attractions), things_to_do: JSON.stringify(d.things), best_time: d.bestTime || '',
      travel_tips: JSON.stringify(d.tips), safety_info: d.safety || '',
      entry_fee: d.entry_fee ?? null, opening_hours: d.opening_hours ?? null, info_verified: d.info_verified ?? 0,
      budget_low: d.budget_low ?? 6500, budget_mid: d.budget_mid ?? 15000, budget_high: d.budget_high ?? 32000,
      latitude: d.lat, longitude: d.lng, image_url: d.image, gallery: JSON.stringify(d.gallery),
      featured: d.featured ?? 0, hidden_gem: d.hidden ?? 0, popularity: d.popularity ?? 0,
      experiences: JSON.stringify(d.experiences), is_published: 1, created_at: ts, updated_at: ts
    });
  }
  for (const a of articles) {
    if (await database.collection('travel_articles').findOne({ slug: a.slug })) continue;
    const id = await nextId('travel_articles');
    await database.collection('travel_articles').insertOne({
      id, slug: a.slug, title: a.title, excerpt: a.excerpt, content: a.content, image_url: a.image,
      author_name: 'LankaExplore Editorial', category: a.category, read_time: a.readTime, published: 1,
      created_at: a.createdAt || ts, updated_at: ts
    });
  }
  await database.collection('meta').updateOne({ key: 'seed_version' }, { $set: { value: 'mongo-1' } }, { upsert: true });
}

async function ensureCounters(database) {
  const names = ['users', 'categories', 'provinces', 'districts', 'destinations', 'reviews', 'trips', 'trip_days', 'trip_items', 'travel_articles'];
  for (const name of names) {
    const top = await database.collection(name).find({ id: { $type: 'number' } }).sort({ id: -1 }).limit(1).toArray();
    if (top[0]) {
      await database.collection('counters').updateOne({ _id: name }, { $max: { seq: top[0].id } }, { upsert: true });
    }
  }
}

async function ensureAdmin(database) {
  const email = (process.env.ADMIN_EMAIL || 'admin@lankaexplore.lk').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return;
  const existing = await database.collection('users').findOne({ email });
  if (existing) {
    if (existing.role !== 'admin') await database.collection('users').updateOne({ id: existing.id }, { $set: { role: 'admin' } });
    return;
  }
  const salt = randomHex(16);
  const hash = await hashPassword(password, salt);
  const id = await nextId('users');
  const ts = now();
  await database.collection('users').insertOne({
    id, name: 'LankaExplore Admin', email, password_hash: hash, password_salt: salt,
    role: 'admin', status: 'active', avatar_url: null, bio: 'Platform administrator', created_at: ts, updated_at: ts
  });
}
