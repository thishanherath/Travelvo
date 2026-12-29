// Saved destinations data access (MongoDB).
import { getDb, runResult } from '../db/index.js';
import { attachCards } from './DestinationModel.js';

const WishlistModel = {
  async idsForUser(env, userId) {
    if (!userId) return new Set();
    const rows = await getDb().collection('wishlists').find({ user_id: userId }, { projection: { _id: 0, destination_id: 1 } }).toArray();
    return new Set(rows.map((r) => r.destination_id));
  },

  async listForUser(env, userId) {
    const db = getDb();
    const saved = await db.collection('wishlists').find({ user_id: userId }).sort({ created_at: -1 }).toArray();
    if (!saved.length) return [];
    const docs = await db.collection('destinations').find({ id: { $in: saved.map((s) => s.destination_id) } }).toArray();
    const cards = await attachCards(db, docs);
    const map = new Map(cards.map((c) => [c.id, c]));
    return saved.map((s) => map.get(s.destination_id)).filter(Boolean);
  },

  async add(env, userId, destinationId, ts) {
    const r = await getDb().collection('wishlists').updateOne(
      { user_id: userId, destination_id: destinationId },
      { $setOnInsert: { created_at: ts } },
      { upsert: true }
    );
    return runResult(0, r.upsertedCount || r.modifiedCount);
  },

  async remove(env, userId, destinationId) {
    const r = await getDb().collection('wishlists').deleteOne({ user_id: userId, destination_id: destinationId });
    return runResult(0, r.deletedCount);
  }
};

export default WishlistModel;
