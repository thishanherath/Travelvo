/**
 * index.js — Backend entry point: Express + MongoDB.
 *
 * Security hardening applied here:
 *   - x-powered-by header removed (do not advertise the stack).
 *   - Strict security headers added to every response.
 *   - Same-origin check on all state-changing API requests.
 *   - Raw body parsing (no automatic JSON parsing) so the Web API adapter
 *     controls content-type negotiation.
 */

import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDb, getFiles } from './db/index.js';
import { isSameOrigin } from './middleware/auth.js';
import { routeApi } from './routes/index.js';
import DestinationModel from './models/DestinationModel.js';
import { json, fail } from './views/response.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// Remove the Express fingerprint header.
app.disable('x-powered-by');

// ── Security headers middleware ──────────────────────────────────────────────

app.use((req, res, next) => {
  // Prevent MIME sniffing.
  res.setHeader('X-Content-Type-Options', 'nosniff');
  // Block framing (clickjacking).
  res.setHeader('X-Frame-Options', 'DENY');
  // Force HTTPS in production.
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  }
  // Referrer policy.
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  // Minimal permissions policy.
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // Content Security Policy for the API (documents served by backend/static should
  // override this with a tighter policy).
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; frame-ancestors 'none';",
  );
  next();
});

// ── Web API adapter helpers ──────────────────────────────────────────────────

function toWebRequest(req) {
  const origin = `${req.protocol}://${req.get('host')}`;
  const url = `${origin}${req.originalUrl}`;
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) value.forEach((v) => headers.append(key, v));
    else headers.set(key, value);
  }
  const init = { method: req.method, headers };
  if (!['GET', 'HEAD'].includes(req.method) && Buffer.isBuffer(req.body) && req.body.length > 0) {
    init.body = req.body;
  }
  return new Request(url, init);
}

async function sendWebResponse(res, webRes, method) {
  res.status(webRes.status);
  const cookies = typeof webRes.headers.getSetCookie === 'function' ? webRes.headers.getSetCookie() : [];
  for (const [key, value] of webRes.headers.entries()) {
    if (key.toLowerCase() === 'set-cookie') continue;
    res.setHeader(key, value);
  }
  // Set-Cookie headers must be sent as an array to Express so each cookie
  // attribute is preserved correctly.
  if (cookies.length) res.setHeader('set-cookie', cookies);
  if (method === 'HEAD') return res.end();
  res.send(Buffer.from(await webRes.arrayBuffer()));
}

// ── API route handler ────────────────────────────────────────────────────────

app.use('/api', express.raw({ type: () => true, limit: '6mb' }), async (req, res) => {
  const webReq = toWebRequest(req);
  const url = new URL(webReq.url);
  const method = webReq.method.toUpperCase();
  const env = { ...process.env, FILES: getFiles() };

  try {
    if (!['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      return await sendWebResponse(res, fail(405, 'Method not allowed.'), method);
    }

    // CSRF / same-origin guard for all state-changing requests.
    if (method !== 'GET' && method !== 'HEAD' && !isSameOrigin(webReq, env)) {
      return await sendWebResponse(res, fail(403, 'This request came from an untrusted origin.'), method);
    }

    let webRes;

    if (url.pathname === '/api/health' && method === 'GET') {
      const destinations = await DestinationModel.countPublished(env);
      webRes = json({ ok: true, service: 'Travelvo API', destinations, time: new Date().toISOString() });
    } else {
      webRes = await routeApi(webReq, env, url, {});
    }

    await sendWebResponse(res, webRes, method);
  } catch (err) {
    console.error('API error', url.pathname, err?.stack || err);
    if (!res.headersSent) {
      await sendWebResponse(res, fail(500, 'Something went wrong on our side. Please try again.'), method);
    }
  }
});

// ── Frontend static serving ──────────────────────────────────────────────────

const frontendDist = path.resolve(__dirname, '../frontend/dist');
if (fs.existsSync(frontendDist)) {
  // Serve static assets with a relaxed CSP (the SPA sets its own).
  app.use(express.static(frontendDist, { index: false }));
  app.get('*', (req, res) => {
    // Remove the strict API-only CSP for HTML document responses.
    res.removeHeader('Content-Security-Policy');
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
} else {
  app.get('/', (req, res) =>
    res.json({ ok: true, service: 'Travelvo API', message: 'Frontend build not found. Run npm run build in the frontend directory.' }),
  );
}

// ── Start ────────────────────────────────────────────────────────────────────

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '127.0.0.1';

try {
  await connectDb();
  app.listen(PORT, HOST, () => console.log(`Travelvo backend listening on http://${HOST}:${PORT}`));
} catch (err) {
  console.error('Failed to start Travelvo backend:', err.message);
  process.exit(1);
}
