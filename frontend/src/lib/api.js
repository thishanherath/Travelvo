/**
 * api.js — Fetch wrapper with JWT access-token management.
 *
 * Token strategy
 * ──────────────
 * • The access token (15 min JWT) is kept in a module-level variable and in a
 *   non-HttpOnly cookie `le_at`.  It is sent as a Bearer header on every request.
 * • The refresh token (30 day JWT) lives ONLY in the HttpOnly `le_rt` cookie and
 *   is never readable by this code — the browser sends it automatically to
 *   POST /api/auth/refresh.
 * • When a request returns 401 and we haven't retried yet, we call
 *   POST /api/auth/refresh, store the new access token, then replay the original
 *   request once.  This is transparent to callers.
 */

export class ApiError extends Error {
  constructor(message, status = 0, fields = null) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

// ── In-memory access token ───────────────────────────────────────────────────

let _accessToken = null;

/** Set by AuthProvider after login / register / refresh. */
export function setAccessToken(token) {
  _accessToken = token || null;
}

/** Read by AuthProvider when it needs the current token. */
export function getAccessToken() {
  return _accessToken;
}

// ── Refresh logic ────────────────────────────────────────────────────────────

let _refreshPromise = null; // Deduplicates concurrent refresh attempts.

async function attemptRefresh() {
  if (_refreshPromise) return _refreshPromise;
  _refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'same-origin', // sends the le_rt HttpOnly cookie
      });
      if (!res.ok) {
        _accessToken = null;
        return null;
      }
      const data = await res.json();
      _accessToken = data.accessToken || null;
      return _accessToken;
    } catch {
      _accessToken = null;
      return null;
    } finally {
      _refreshPromise = null;
    }
  })();
  return _refreshPromise;
}

// ── Core fetch wrapper ───────────────────────────────────────────────────────

/**
 * api(path, options) — make an authenticated API request.
 *
 * Automatically:
 *   • Adds Authorization: Bearer <token> when a token is available.
 *   • On 401, tries one token refresh then replays the request.
 *   • Throws ApiError on non-2xx responses.
 */
export async function api(path, { method = 'GET', body, signal, _retry = false } = {}) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;

  const headers = {};
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  if (_accessToken) headers['Authorization'] = `Bearer ${_accessToken}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: 'same-origin',
      headers,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }

  // Transparent token refresh on 401 — only once per request.
  if (res.status === 401 && !_retry) {
    const newToken = await attemptRefresh();
    if (newToken) {
      return api(path, { method, body, signal, _retry: true });
    }
    // Refresh failed — the user is effectively signed out.
    _accessToken = null;
  }

  let data = null;
  try { data = await res.json(); } catch { data = null; }

  if (!res.ok) {
    throw new ApiError(
      data?.error || 'Something went wrong. Please try again.',
      res.status,
      data?.fields || null,
    );
  }
  return data;
}

// ── Utility functions ────────────────────────────────────────────────────────

export const cn = (...parts) => parts.filter(Boolean).join(' ');

export function formatLKR(value) {
  return `LKR ${Math.round(Number(value) || 0).toLocaleString('en-LK')}`;
}

export function formatDate(dateStr, opts = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!dateStr) return '';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? new Date(dateStr + 'T00:00:00') : new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', opts);
}

export function formatTripRange(start, end) {
  if (!start || !end) return '';
  const s = new Date(start + 'T00:00:00');
  const e = new Date(end + 'T00:00:00');
  const sameYear = s.getFullYear() === e.getFullYear();
  const sameMonth = sameYear && s.getMonth() === e.getMonth();
  if (sameMonth) return `${s.getDate()}–${e.getDate()} ${s.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}`;
  if (sameYear) return `${s.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${e.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  return `${formatDate(start)} – ${formatDate(end)}`;
}
