/**
 * authController.js — Authentication and profile controllers.
 *
 * Token strategy
 * ──────────────
 * Access token  : HS256 JWT, 15-minute lifetime.
 *                 Returned in the response body AND as a non-HttpOnly cookie
 *                 `le_at` so the frontend can read it and send it as a
 *                 Bearer header on every request.
 *
 * Refresh token : HS256 JWT, 30-day lifetime.
 *                 ONLY sent as an HttpOnly, SameSite=Strict cookie `le_rt`
 *                 scoped to /api/auth/refresh. Never visible to JavaScript.
 *                 Its jti is stored hashed in MongoDB so it can be revoked.
 *
 * Token refresh flow
 * ──────────────────
 *   POST /api/auth/refresh  (cookie le_rt sent automatically by the browser)
 *   → verify refresh JWT signature + check jti in DB
 *   → revoke old jti, issue new access + refresh tokens (token rotation)
 *   → return new access token in body + set both new cookies
 *
 * Logout
 * ──────
 *   POST /api/auth/logout
 *   → revokes the refresh token jti from DB
 *   → clears both cookies (Max-Age=0)
 */

import {
  EMAIL_RE,
  clearTokenCookies,
  hashPassword,
  randomHex,
  accessTokenCookie,
  refreshTokenCookie,
  parseCookies,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  validatePassword,
  verifyPassword,
} from '../lib/crypto.js';
import { readJson, str, nowIso, isValidImageUrl, getClientIp } from '../lib/http.js';
import { limitOrFail } from '../middleware/rateLimit.js';
import { requireUser, requireFullUser } from '../middleware/auth.js';
import UserModel from '../models/UserModel.js';
import { json, fail } from '../views/response.js';
import { publicUser } from '../views/presenters.js';

// ── Internal helpers ─────────────────────────────────────────────────────────

/**
 * Issue a fresh access + refresh token pair for a user.
 * Stores the refresh token's jti in the database.
 * Returns an object with both tokens and the cookie header strings.
 */
async function issueTokenPair(user, request, env) {
  // Access token — carry { id, role, status } in the payload so auth guards
  // need no DB lookup on the hot path.
  const accessToken = signAccessToken({ id: user.id, role: user.role, status: user.status }, env);

  // Refresh token — jti is a random hex so it can be stored hashed in DB.
  const jti = randomHex(32);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const refreshToken = signRefreshToken(user.id, jti, env);

  await UserModel.storeRefreshToken(env, { jti, userId: user.id, expiresAt });

  return {
    accessToken,
    refreshToken,
    jti,
    cookies: [
      accessTokenCookie(accessToken, request),
      refreshTokenCookie(refreshToken, request),
    ],
  };
}

// ── Controller ───────────────────────────────────────────────────────────────

const AuthController = {
  async register(request, env) {
    const limited = await limitOrFail(env, `register:${getClientIp(request)}`, 8, 3600);
    if (limited) return limited;

    const body = await readJson(request);
    if (!body) return fail(400, 'Invalid request body.');

    const name = str(body.name, 60);
    const email = str(body.email, 254).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    const errors = {};
    if (name.length < 2) errors.name = 'Enter your name (at least 2 characters).';
    if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';
    const pwErr = validatePassword(password);
    if (pwErr) errors.password = pwErr;
    if (Object.keys(errors).length) return fail(422, 'Please check the highlighted fields.', { fields: errors });

    if (await UserModel.emailExists(env, email)) {
      return fail(409, 'An account with this email already exists.');
    }

    const salt = randomHex(16);
    const hash = await hashPassword(password, salt);
    let result;
    try {
      result = await UserModel.create(env, { name, email, hash, salt, ts: nowIso() });
    } catch {
      return fail(409, 'An account with this email already exists.');
    }

    const userId = result.meta?.last_row_id;
    const user = await UserModel.findPublicById(env, userId);
    const { accessToken, cookies } = await issueTokenPair(user, request, env);

    return json(
      { user: publicUser(user), accessToken },
      201,
      { 'Set-Cookie': cookies },
    );
  },

  async login(request, env) {
    const limited = await limitOrFail(env, `login:${getClientIp(request)}`, 20, 900);
    if (limited) return limited;

    const body = await readJson(request);
    if (!body) return fail(400, 'Invalid request body.');

    const email = str(body.email, 254).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) return fail(422, 'Enter your email and password.');

    const user = await UserModel.findByEmail(env, email);
    // Always run verifyPassword even on a miss to prevent user-enumeration via timing.
    const dummySalt = 'ffffffffffffffffffffffffffffffff';
    const dummyHash = '0000000000000000000000000000000000000000000000000000000000000000';
    const ok = user
      ? await verifyPassword(password, user.password_salt, user.password_hash)
      : await verifyPassword(password, dummySalt, dummyHash).then(() => false);

    if (!ok) return fail(401, 'Email or password is incorrect.');
    if (user.status !== 'active') return fail(403, 'This account has been suspended. Please contact support.');

    const { accessToken, cookies } = await issueTokenPair(user, request, env);

    return json(
      { user: publicUser(user), accessToken },
      200,
      { 'Set-Cookie': cookies },
    );
  },

  /**
   * POST /api/auth/refresh
   * Uses the HttpOnly le_rt cookie to rotate tokens.
   * Token rotation: each refresh invalidates the old jti and issues a new one.
   */
  async refresh(request, env) {
    const rawRefresh = parseCookies(request.headers.get('Cookie') || '').le_rt;
    if (!rawRefresh) return fail(401, 'No refresh token. Please sign in again.');

    const payload = verifyRefreshToken(rawRefresh, env);
    if (!payload?.jti) return fail(401, 'Refresh token is invalid or expired. Please sign in again.');

    // Confirm the jti exists in the database (not revoked).
    const stored = await UserModel.findRefreshToken(env, payload.jti);
    if (!stored) return fail(401, 'Session has been revoked. Please sign in again.');

    // Fetch the user to get current role / status.
    const user = await UserModel.findPublicById(env, stored.user_id);
    if (!user || user.status !== 'active') {
      await UserModel.revokeRefreshToken(env, payload.jti);
      return fail(401, 'Account is no longer active.');
    }

    // Revoke the old token and issue fresh pair (rotation).
    await UserModel.revokeRefreshToken(env, payload.jti);
    const { accessToken, cookies } = await issueTokenPair(user, request, env);

    return json(
      { user: publicUser(user), accessToken },
      200,
      { 'Set-Cookie': cookies },
    );
  },

  async logout(request, env) {
    const rawRefresh = parseCookies(request.headers.get('Cookie') || '').le_rt;
    if (rawRefresh) {
      const payload = verifyRefreshToken(rawRefresh, env);
      if (payload?.jti) {
        await UserModel.revokeRefreshToken(env, payload.jti).catch(() => {});
      }
    }
    return json({ ok: true }, 200, { 'Set-Cookie': clearTokenCookies(request) });
  },

  async me(request, env) {
    const { user, response } = requireUser(request, env);
    if (response) return json({ user: null, stats: null });

    // Fetch the full public record from DB (access token only carries id/role/status).
    const fullUser = await UserModel.findPublicById(env, user.id);
    if (!fullUser) return json({ user: null, stats: null });

    const stats = await UserModel.counts(env, user.id);
    return json({ user: publicUser(fullUser), stats });
  },

  async updateProfile(request, env) {
    const { user: tokenUser, response } = requireUser(request, env);
    if (response) return response;

    const body = await readJson(request);
    if (!body) return fail(400, 'Invalid request body.');

    // Fetch full record for current values and password verification.
    const full = await UserModel.findFullById(env, tokenUser.id);
    if (!full) return fail(401, 'User not found.');

    const name = body.name === undefined ? full.name : str(body.name, 60);
    const bio = body.bio === undefined ? full.bio || '' : str(body.bio, 400);
    const avatar = body.avatarUrl === undefined ? full.avatar_url : str(body.avatarUrl, 500);

    if (name.length < 2) return fail(422, 'Name must be at least 2 characters.');
    if (avatar && !isValidImageUrl(avatar)) return fail(422, 'Enter a valid image URL or upload a photo.');

    let newHash = full.password_hash;
    let newSalt = full.password_salt;

    if (body.newPassword) {
      if (!body.currentPassword) return fail(422, 'Enter your current password to set a new one.');
      const ok = await verifyPassword(body.currentPassword, full.password_salt, full.password_hash);
      if (!ok) return fail(403, 'Current password is incorrect.');
      const pwErr = validatePassword(body.newPassword);
      if (pwErr) return fail(422, pwErr);
      newSalt = randomHex(16);
      newHash = await hashPassword(body.newPassword, newSalt);
    }

    await UserModel.updateProfile(env, tokenUser.id, {
      name, bio, avatar, passwordHash: newHash, passwordSalt: newSalt, ts: nowIso(),
    });

    // If password changed, revoke all other refresh tokens (force re-login on other devices).
    if (body.newPassword) {
      const rawRefresh = parseCookies(request.headers.get('Cookie') || '').le_rt;
      if (rawRefresh) {
        const payload = verifyRefreshToken(rawRefresh, env);
        if (payload?.jti) {
          await UserModel.revokeOtherRefreshTokens(env, tokenUser.id, payload.jti);
        }
      }
    }

    const updated = await UserModel.findPublicById(env, tokenUser.id);
    return json({ user: publicUser(updated) });
  },

  async myReviews(request, env) {
    const { user, response } = requireUser(request, env);
    if (response) return response;

    const rows = await UserModel.reviewsWithDestination(env, user.id);
    return json({
      items: rows.map((r) => ({
        id: r.id, rating: r.rating, title: r.title, body: r.body,
        images: JSON.parse(r.images || '[]'), status: r.status,
        createdAt: r.created_at, updatedAt: r.updated_at,
        destination: { name: r.destination_name, slug: r.destination_slug, imageUrl: r.destination_image },
      })),
    });
  },
};

export default AuthController;
