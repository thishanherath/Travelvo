// Review data access (MongoDB).
import { getDb, nextId, runResult } from '../db/index.js';

const strip = (doc) => { if (!doc) return doc; const { _id, ...rest } = doc; return rest; };

async function withUsers(db, rows) {
  if (!rows.length) return [];
  const users = await db.collection('users').find({ id: { $in: [...new Set(rows.map((r) => r.user_id))] } }).toArray();
  const map = new Map(users.map((u) => [u.id, u]));
  return rows.map((raw) => {
    const r = strip(raw);
    const u = map.get(r.user_id) || {};
    return { ...r, user_name: u.name || 'Traveller', user_avatar: u.avatar_url || null };
  });
}

const ReviewModel = {
  async listApprovedForDestination(env, destinationId) {
    const db = getDb();
    const rows = await db.collection('reviews').find({ destination_id: destinationId, status: 'approved' }).sort({ created_at: -1 }).limit(50).toArray();
    return withUsers(db, rows);
  },

  async findOwnForDestination(env, destinationId, userId) {
    const db = getDb();
    const row = await db.collection('reviews').findOne({ destination_id: destinationId, user_id: userId });
    if (!row) return null;
    const [withUser] = await withUsers(db, [row]);
    return withUser;
  },

  async findById(env, id) {
    return strip(await getDb().collection('reviews').findOne({ id }));
  },

  async findWithUser(env, id) {
    const db = getDb();
    const row = await db.collection('reviews').findOne({ id });
    if (!row) return null;
    const [withUser] = await withUsers(db, [row]);
    return withUser;
  },

  async findByDestinationAndUser(env, destinationId, userId) {
    return strip(await getDb().collection('reviews').findOne({ destination_id: destinationId, user_id: userId }, { projection: { _id: 0, id: 1 } }));
  },

  async create(env, destinationId, userId, { rating, title, text, images }, ts) {
    const id = await nextId('reviews');
    await getDb().collection('reviews').insertOne({
      id, destination_id: destinationId, user_id: userId, rating, title, body: text,
      images: JSON.stringify(images), status: 'approved', created_at: ts, updated_at: ts
    });
    return runResult(id, 1);
  },

  async update(env, id, { rating, title, text, images, status }, ts) {
    const r = await getDb().collection('reviews').updateOne({ id }, { $set: { rating, title, body: text, images: JSON.stringify(images), status, updated_at: ts } });
    return runResult(0, r.modifiedCount);
  },

  async remove(env, id) {
    const r = await getDb().collection('reviews').deleteOne({ id });
    return runResult(0, r.deletedCount);
  },

  async adminList(env, filter) {
    const db = getDb();
    const query = filter === 'all' ? {} : { status: filter };
    const rows = await db.collection('reviews').find(query).sort({ created_at: -1 }).limit(200).toArray();
    if (!rows.length) return [];
    const [users, dests] = await Promise.all([
      db.collection('users').find({ id: { $in: [...new Set(rows.map((r) => r.user_id))] } }).toArray(),
      db.collection('destinations').find({ id: { $in: [...new Set(rows.map((r) => r.destination_id))] } }).toArray()
    ]);
    const uMap = new Map(users.map((u) => [u.id, u]));
    const dMap = new Map(dests.map((d) => [d.id, d]));
    return rows.map((raw) => {
      const r = strip(raw);
      const u = uMap.get(r.user_id) || {};
      const d = dMap.get(r.destination_id) || {};
      return {
        ...r, user_name: u.name, user_email: u.email, destination_name: d.name,
        destination_slug: d.slug, destination_image: d.image_url
      };
    });
  },

  async countByStatus(env) {
    const db = getDb();
    const [approved, pending, rejected] = await Promise.all([
      db.collection('reviews').countDocuments({ status: 'approved' }),
      db.collection('reviews').countDocuments({ status: 'pending' }),
      db.collection('reviews').countDocuments({ status: 'rejected' })
    ]);
    return { all: approved + pending + rejected, approved, pending, rejected };
  },

  async updateStatus(env, id, status, ts) {
    const r = await getDb().collection('reviews').updateOne({ id }, { $set: { status, updated_at: ts } });
    return runResult(0, r.modifiedCount);
  }
};

export default ReviewModel;
