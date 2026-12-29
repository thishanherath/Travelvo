/**
 * UserModel.js — User account and refresh-token data access (MongoDB).
 *
 * Refresh tokens are stored hashed (SHA-256) in the `refresh_tokens`
 * collection alongside a jti (JWT ID) so individual tokens can be revoked
 * without invalidating the entire account.
 */

import { getDb, nextId, runResult } from '../db/index.js';
import { hashToken } from '../lib/crypto.js';

const PUBLIC_PROJECTION = { _id: 0, id: 1, name: 1, email: 1, role: 1, status: 1, avatar_url: 1, bio: 1, created_at: 1 };
const escapeRegex = (s = '') => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const UserModel = {
  // ── Lookups ────────────────────────────────────────────────────────────────

  async findPublicById(env, id) {
    return getDb().collection('users').findOne({ id }, { projection: PUBLIC_PROJECTION });
  },

  async findFullById(env, id) {
    return getDb().collection('users').findOne({ id }, { projection: { _id: 0 } });
  },

  async findByEmail(env, email) {
    return getDb().collection('users').findOne({ email }, { projection: { _id: 0 } });
  },

  async emailExists(env, email) {
    return getDb().collection('users').findOne({ email }, { projection: { _id: 0, id: 1 } });
  },

  // ── Account creation ───────────────────────────────────────────────────────

  async create(env, { name, email, hash, salt, ts }) {
    const id = await nextId('users');
    await getDb().collection('users').insertOne({
      id, name, email, password_hash: hash, password_salt: salt,
      role: 'user', status: 'active',
      avatar_url: null, bio: '', created_at: ts, updated_at: ts,
    });
    return runResult(id, 1);
  },

  async createAdmin(env, { name, email, hash, salt, ts, bio = 'Platform administrator' }) {
    const id = await nextId('users');
    await getDb().collection('users').insertOne({
      id, name, email, password_hash: hash, password_salt: salt,
      role: 'admin', status: 'active',
      avatar_url: null, bio, created_at: ts, updated_at: ts,
    });
    return runResult(id, 1);
  },

  // ── Profile ────────────────────────────────────────────────────────────────

  async updateProfile(env, id, { name, bio, avatar, passwordHash, passwordSalt, ts }) {
    const r = await getDb().collection('users').updateOne(
      { id },
      { $set: { name, bio, avatar_url: avatar || null, password_hash: passwordHash, password_salt: passwordSalt, updated_at: ts } },
    );
    return runResult(0, r.modifiedCount);
  },

  // ── Activity counts ────────────────────────────────────────────────────────

  async counts(env, userId) {
    const db = getDb();
    const [wishlist, trips, reviews] = await Promise.all([
      db.collection('wishlists').countDocuments({ user_id: userId }),
      db.collection('trips').countDocuments({ user_id: userId }),
      db.collection('reviews').countDocuments({ user_id: userId }),
    ]);
    return { wishlist, trips, reviews };
  },

  async reviewsWithDestination(env, userId) {
    const db = getDb();
    const rows = await db
      .collection('reviews')
      .find({ user_id: userId }, { projection: { _id: 0 } })
      .sort({ created_at: -1 })
      .toArray();
    if (!rows.length) return [];
    const dests = await db
      .collection('destinations')
      .find({ id: { $in: [...new Set(rows.map((r) => r.destination_id))] } })
      .toArray();
    const map = new Map(dests.map((d) => [d.id, d]));
    return rows.map((r) => {
      const d = map.get(r.destination_id) || {};
      return { ...r, destination_name: d.name, destination_slug: d.slug, destination_image: d.image_url };
    });
  },

  // ── Refresh tokens (JWT jti store) ────────────────────────────────────────
  //
  // We store only the SHA-256 hash of the raw refresh token value.
  // The actual JWT is never persisted — only its jti claim is recorded so
  // we can revoke individual tokens (e.g. logout from one device).

  async storeRefreshToken(env, { jti, userId, expiresAt }) {
    const jtiHash = await hashToken(jti);
    await getDb().collection('refresh_tokens').insertOne({
      jti_hash: jtiHash,
      user_id: userId,
      expires_at: expiresAt,
      expires_at_date: new Date(expiresAt),
      created_at: new Date().toISOString(),
    });
  },

  async findRefreshToken(env, jti) {
    const jtiHash = await hashToken(jti);
    const now = new Date().toISOString();
    return getDb().collection('refresh_tokens').findOne({
      jti_hash: jtiHash,
      expires_at: { $gt: now },
    });
  },

  async revokeRefreshToken(env, jti) {
    const jtiHash = await hashToken(jti);
    await getDb().collection('refresh_tokens').deleteOne({ jti_hash: jtiHash });
  },

  async revokeAllRefreshTokens(env, userId) {
    await getDb().collection('refresh_tokens').deleteMany({ user_id: userId });
  },

  /** Keep one token (the current device) and revoke all others. */
  async revokeOtherRefreshTokens(env, userId, keepJti) {
    const keepHash = await hashToken(keepJti);
    await getDb().collection('refresh_tokens').deleteMany({
      user_id: userId,
      jti_hash: { $ne: keepHash },
    });
  },

  // ── Admin ──────────────────────────────────────────────────────────────────

  async listForAdmin(env, q) {
    const db = getDb();
    const filter = q
      ? { $or: [{ name: { $regex: escapeRegex(q), $options: 'i' } }, { email: { $regex: escapeRegex(q), $options: 'i' } }] }
      : {};
    const users = await db
      .collection('users')
      .find(filter, { projection: { _id: 0 } })
      .sort({ created_at: -1 })
      .limit(200)
      .toArray();
    return Promise.all(
      users.map(async (u) => {
        const [review_count, trip_count, wishlist_count] = await Promise.all([
          db.collection('reviews').countDocuments({ user_id: u.id }),
          db.collection('trips').countDocuments({ user_id: u.id }),
          db.collection('wishlists').countDocuments({ user_id: u.id }),
        ]);
        return { ...u, review_count, trip_count, wishlist_count };
      }),
    );
  },

  async countActiveAdmins(env) {
    return getDb().collection('users').countDocuments({ role: 'admin', status: 'active' });
  },

  async updateRoleStatus(env, id, role, status, ts) {
    const r = await getDb().collection('users').updateOne({ id }, { $set: { role, status, updated_at: ts } });
    return runResult(0, r.modifiedCount);
  },

  async setRole(env, id, role) {
    const r = await getDb().collection('users').updateOne({ id }, { $set: { role } });
    return runResult(0, r.modifiedCount);
  },
};

export default UserModel;
