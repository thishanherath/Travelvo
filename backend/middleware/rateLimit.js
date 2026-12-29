import RateLimitModel from '../models/RateLimitModel.js';
import { fail } from '../views/response.js';

export async function limitOrFail(env, bucket, limit, windowSeconds) {
  const r = await RateLimitModel.consume(env, bucket, limit, windowSeconds);
  if (r.ok) return null;
  return fail(429, 'Too many requests. Please wait and try again.', { retryAfter: r.retryAfter });
}
