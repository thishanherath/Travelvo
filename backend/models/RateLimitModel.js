// Fixed-window rate limiter stored in MongoDB.
import { getDb } from '../db/index.js';

const RateLimitModel = {
  async consume(env, key, limit, windowSeconds) {
    const col = getDb().collection('rate_limits');
    const now = Date.now();
    const row = await col.findOne({ _id: key });
    if (!row || row.reset_at < now) {
      const resetAt = now + windowSeconds * 1000;
      await col.updateOne({ _id: key }, { $set: { count: 1, reset_at: resetAt, expire_at: new Date(resetAt) } }, { upsert: true });
      return { ok: true };
    }
    if (row.count >= limit) return { ok: false, retryAfter: Math.ceil((row.reset_at - now) / 1000) };
    await col.updateOne({ _id: key }, { $inc: { count: 1 } });
    return { ok: true };
  }
};

export default RateLimitModel;
