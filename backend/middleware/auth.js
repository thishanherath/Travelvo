/**
 * auth.js — Request-level authentication guards.
 *
 * Token resolution order for every request:
 *   1. Authorization: Bearer <access-token>   (preferred for XHR / fetch)
 *   2. le_at cookie                            (fallback for same-origin browser requests)
 *
 * On a valid, non-expired access token the user is derived from the JWT
 * payload alone — no DB round-trip needed. This is the main performance
 * benefit of JWT over the previous opaque-token approach.
 *
 * The DB is only hit when:
 *   - A refresh is requested (POST /api/auth/refresh)
 *   - The token is valid but we need the full user record (e.g. profile update)
 */

import { parseCookies, verifyAccessToken } from '../lib/crypto.js';
import UserModel from '../models/UserModel.js';
import { fail } from '../views/response.js';

// ── Token extraction ─────────────────────────────────────────────────────────

function extractToken(request) {
  // 1. Explicit Authorization header.
  const auth = request.headers.get('Authorization') || '';
  if (auth.startsWith('Bearer ')) {
    const t = auth.slice(7).trim();
    if (t) return t;
  }
  // 2. Cookie fallback for browser same-origin requests.
  return parseCookies(request.headers.get('Cookie') || '').le_at || null;
}

// ── Public helpers ───────────────────────────────────────────────────────────

/**
 * Returns the authenticated user object derived from the JWT, or null.
 * Does NOT hit the database — fast path for every public route that only
 * needs to know who the caller is (e.g. wishlist state on destination cards).
 *
 * Returns a lightweight object: { id, role, status }
 * For the full DB record call UserModel.findPublicById().
 */
export function getTokenUser(request, env) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyAccessToken(token, env);
  if (!payload) return null;
  if (payload.status !== 'active') return null;
  return { id: Number(payload.sub), role: payload.role, status: payload.status };
}

/**
 * authUser — alias used by public controllers that may optionally show
 * user-specific data (e.g. is a destination wishlisted?).
 */
export function authUser(request, env) {
  return getTokenUser(request, env);
}

/**
 * requireUser — returns { user } or { response: 401 }.
 * user is { id, role, status } — no DB call.
 */
export function requireUser(request, env) {
  const user = getTokenUser(request, env);
  if (!user) return { response: fail(401, 'Please sign in to continue.') };
  return { user };
}

/**
 * requireAdmin — returns { user } or { response: 401/403 }.
 */
export function requireAdmin(request, env) {
  const user = getTokenUser(request, env);
  if (!user) return { response: fail(401, 'Please sign in to continue.') };
  if (user.role !== 'admin') return { response: fail(403, 'Administrator access is required.') };
  return { user };
}

/**
 * requireFullUser — like requireUser but fetches the full DB record.
 * Use only when the full profile is genuinely needed (profile update, etc.).
 */
export async function requireFullUser(request, env) {
  const { user, response } = requireUser(request, env);
  if (response) return { response };
  const full = await UserModel.findFullById(env, user.id);
  if (!full || full.status !== 'active') return { response: fail(401, 'Session is no longer valid.') };
  return { user: full };
}

// ── CSRF / same-origin guard ─────────────────────────────────────────────────

/**
 * Checks that state-changing requests come from an allowed origin.
 * Requests without an Origin header (curl, server-to-server) pass through
 * because they are protected by SameSite=Strict on the refresh cookie.
 */
export function isSameOrigin(request, env) {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  const allowed = new Set([new URL(request.url).origin]);
  if (env.APP_ORIGIN) allowed.add(env.APP_ORIGIN.replace(/\/$/, ''));
  if (env.ALLOWED_ORIGINS) {
    env.ALLOWED_ORIGINS.split(',').forEach((o) => allowed.add(o.trim().replace(/\/$/, '')));
  }
  return allowed.has(origin.replace(/\/$/, ''));
}
