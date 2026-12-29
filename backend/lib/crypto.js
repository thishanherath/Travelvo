/**
 * crypto.js — Password hashing, JWT token signing/verification, and cookie helpers.
 *
 * Access tokens  : short-lived JWT (15 min), sent in Authorization header OR
 *                  as a secure HttpOnly cookie `le_at`.
 * Refresh tokens : long-lived JWT (30 days), stored ONLY as a HttpOnly,
 *                  SameSite=Strict cookie `le_rt`. Never exposed to JS.
 *
 * Both tokens are RS256-free (we use HS256 with secrets ≥ 512 bits from env).
 * jsonwebtoken runs in Node; for a Workers deploy swap it for jose.
 */

import jwt from 'jsonwebtoken';

const enc = new TextEncoder();

// ── Hex helpers ─────────────────────────────────────────────────────────────

export function toHex(buffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function randomHex(bytes = 32) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return [...arr].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ── Password hashing (PBKDF2-SHA-256, 310 000 iterations) ───────────────────
// NIST SP 800-132 recommends ≥ 10 000; OWASP recommends 310 000 for PBKDF2-SHA-256.

export async function hashPassword(password, saltHex) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = new Uint8Array(saltHex.match(/.{2}/g).map((h) => parseInt(h, 16)));
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 310_000, hash: 'SHA-256' },
    key,
    256,
  );
  return toHex(bits);
}

export async function verifyPassword(password, saltHex, expectedHex) {
  const actual = await hashPassword(password, saltHex);
  if (actual.length !== expectedHex.length) return false;
  // Constant-time comparison to prevent timing attacks.
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  return diff === 0;
}

// ── JWT — access token (15 min) ──────────────────────────────────────────────

const ACCESS_TTL_SECONDS  = 15 * 60;        // 15 minutes
const REFRESH_TTL_SECONDS = 30 * 24 * 3600; // 30 days

function accessSecret(env) {
  const s = env?.JWT_SECRET || process.env.JWT_SECRET;
  if (!s) throw new Error('JWT_SECRET is not set. Add it to backend/.env.');
  return s;
}

function refreshSecret(env) {
  const s = env?.JWT_REFRESH_SECRET || process.env.JWT_REFRESH_SECRET;
  if (!s) throw new Error('JWT_REFRESH_SECRET is not set. Add it to backend/.env.');
  return s;
}

/**
 * Sign a short-lived access token.
 * Payload carries only the minimum needed to avoid extra DB round-trips on
 * every request: { sub, role, status }.
 */
export function signAccessToken(payload, env) {
  const { id, role, status } = payload;
  return jwt.sign(
    { sub: String(id), role, status },
    accessSecret(env),
    { algorithm: 'HS256', expiresIn: ACCESS_TTL_SECONDS },
  );
}

/**
 * Sign a long-lived refresh token.
 * Contains only { sub, jti } — the jti (JWT ID) is stored in the DB so the
 * token can be explicitly revoked without waiting for natural expiry.
 */
export function signRefreshToken(userId, jti, env) {
  return jwt.sign(
    { sub: String(userId), jti },
    refreshSecret(env),
    { algorithm: 'HS256', expiresIn: REFRESH_TTL_SECONDS },
  );
}

/** Verify and decode an access token. Returns the decoded payload or null. */
export function verifyAccessToken(token, env) {
  try {
    return jwt.verify(token, accessSecret(env), { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}

/** Verify and decode a refresh token. Returns the decoded payload or null. */
export function verifyRefreshToken(token, env) {
  try {
    return jwt.verify(token, refreshSecret(env), { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}

// ── Cookie helpers ───────────────────────────────────────────────────────────

export function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function isSecure(request) {
  return new URL(request.url).protocol === 'https:';
}

/**
 * Access-token cookie — readable by JS intentionally so the frontend can
 * include it as a Bearer header; short lifetime (15 min) limits blast radius.
 * SameSite=Strict prevents CSRF. NOT HttpOnly.
 */
export function accessTokenCookie(token, request) {
  const secure = isSecure(request) ? '; Secure' : '';
  return `le_at=${encodeURIComponent(token)}; SameSite=Strict; Path=/; Max-Age=${ACCESS_TTL_SECONDS}${secure}`;
}

/**
 * Refresh-token cookie — HttpOnly (never readable by JS), SameSite=Strict,
 * scoped to /api/auth/refresh so it is NOT sent on every request.
 */
export function refreshTokenCookie(token, request) {
  const secure = isSecure(request) ? '; Secure' : '';
  return `le_rt=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/api/auth/refresh; Max-Age=${REFRESH_TTL_SECONDS}${secure}`;
}

export function clearTokenCookies(request) {
  const secure = isSecure(request) ? '; Secure' : '';
  return [
    `le_at=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`,
    `le_rt=; HttpOnly; SameSite=Strict; Path=/api/auth/refresh; Max-Age=0${secure}`,
  ];
}

// ── Misc ─────────────────────────────────────────────────────────────────────

export async function hashToken(token) {
  return toHex(await crypto.subtle.digest('SHA-256', enc.encode(token)));
}

export function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8) return 'Password must be at least 8 characters.';
  if (password.length > 128) return 'Password is too long (max 128 characters).';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
