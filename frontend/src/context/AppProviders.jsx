/**
 * AppProviders.jsx — Global React contexts: Theme, Toast and Auth.
 *
 * Auth strategy
 * ─────────────
 * • On mount, attempt POST /api/auth/refresh (uses the HttpOnly le_rt cookie).
 *   If it succeeds, the returned accessToken is stored in-memory in api.js and
 *   the user is considered signed in.
 * • login() and register() receive the accessToken from the backend response,
 *   store it, and update user state.
 * • logout() calls POST /api/auth/logout (revokes the refresh token on the
 *   server), then clears the in-memory access token.
 * • The access token is kept in a module variable (api.js), not in React state,
 *   so it never triggers unnecessary re-renders and is not visible in
 *   React DevTools.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import { api, setAccessToken } from '../lib/api';

const ThemeCtx = createContext(null);
const AuthCtx  = createContext(null);
const ToastCtx = createContext(null);

// ── Theme ────────────────────────────────────────────────────────────────────

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'light';
    return localStorage.getItem('le-theme') === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
    localStorage.setItem('le-theme', theme);
  }, [theme]);

  const value = useMemo(
    () => ({ theme, toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')) }),
    [theme],
  );
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}
export const useTheme = () => useContext(ThemeCtx);

// ── Toast ────────────────────────────────────────────────────────────────────

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const toast = useCallback(
    (message, type = 'success') => {
      const id = ++idRef.current;
      setToasts((t) => [...t.slice(-3), { id, message, type }]);
      setTimeout(() => dismiss(id), 4200);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-5 z-[2000] flex flex-col items-center gap-2 px-4"
        aria-live="polite"
        role="status"
      >
        {toasts.map((t) => {
          const Icon = t.type === 'error' ? AlertTriangle : t.type === 'info' ? Info : CheckCircle2;
          return (
            <div
              key={t.id}
              className="pointer-events-auto flex max-w-md items-start gap-3 rounded-2xl border border-white/10 bg-charcoal/95 px-4 py-3 text-sm font-semibold text-white shadow-2xl backdrop-blur dark:bg-white dark:text-charcoal"
            >
              <Icon
                size={18}
                className={t.type === 'error' ? 'mt-0.5 shrink-0 text-red-400' : 'mt-0.5 shrink-0 text-gold'}
              />
              <span className="leading-snug">{t.message}</span>
              <button
                onClick={() => dismiss(t.id)}
                className="ml-1 rounded-full p-0.5 opacity-60 transition hover:opacity-100"
                aria-label="Dismiss notification"
              >
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

// ── Auth ─────────────────────────────────────────────────────────────────────

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [stats,   setStats]   = useState({ wishlist: 0, trips: 0, reviews: 0 });
  const [loading, setLoading] = useState(true);

  /**
   * refresh() — called on mount to restore session, and after profile updates.
   *
   * On mount we call GET /auth/me first (returns 200 with user:null when not
   * logged in — no console error). Only if /me returns a user do we know we
   * have a valid access token already in the cookie; otherwise we silently
   * attempt POST /auth/refresh to restore a session from the HttpOnly
   * refresh-token cookie.
   */
  const refresh = useCallback(async () => {
    try {
      // First try /auth/me — it always returns 200, never pollutes the console.
      const meData = await api('/auth/me').catch(() => null);

      if (meData?.user) {
        // Access token is still valid.
        setUser(meData.user);
        if (meData.stats) setStats(meData.stats);
        return;
      }

      // No valid access token — silently attempt a refresh using the HttpOnly cookie.
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'same-origin',
      });

      if (!res.ok) {
        // 401 here just means no refresh cookie (fresh visit / logged out).
        // This is normal — do not log or throw.
        setAccessToken(null);
        setUser(null);
        return;
      }

      const data = await res.json();
      setAccessToken(data.accessToken || null);
      setUser(data.user || null);

      // Fetch stats with the new token.
      if (data.user) {
        const updated = await api('/auth/me').catch(() => null);
        if (updated?.stats) setStats(updated.stats);
      }
    } catch {
      setAccessToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // On mount: attempt to restore session via refresh token.
  useEffect(() => { refresh(); }, [refresh]);

  const login = useCallback(async (email, password) => {
    const data = await api('/auth/login', { method: 'POST', body: { email, password } });
    setAccessToken(data.accessToken || null);
    setUser(data.user || null);
    // Fetch updated stats.
    const meData = await api('/auth/me').catch(() => null);
    if (meData?.stats) setStats(meData.stats);
    return data.user;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const data = await api('/auth/register', { method: 'POST', body: { name, email, password } });
    setAccessToken(data.accessToken || null);
    setUser(data.user || null);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* session already gone */ }
    setAccessToken(null);
    setUser(null);
    setStats({ wishlist: 0, trips: 0, reviews: 0 });
  }, []);

  const refreshStats = useCallback(async () => {
    try {
      const data = await api('/auth/me');
      if (data?.stats) setStats(data.stats);
      if (data?.user)  setUser(data.user);
    } catch { /* ignore */ }
  }, []);

  const value = useMemo(
    () => ({ user, stats, loading, login, register, logout, refresh: refreshStats, setUser }),
    [user, stats, loading, login, register, logout, refreshStats],
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);
