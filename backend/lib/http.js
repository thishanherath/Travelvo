// Small request and validation helpers shared by controllers.
export async function readJson(request, maxBytes = 200000) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > maxBytes) return null;
  try {
    const data = await request.json();
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

export const str = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const boolInt = (v) => (v === true || v === 1 || v === '1' || v === 'true' ? 1 : 0);
export const int = (v, fallback = 0) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : fallback);
export const username = (email = '') => email.split('@')[0].slice(0, 40);
export const nowIso = () => new Date().toISOString();

export function slugify(text = '') {
  return String(text).toLowerCase().normalize('NFKD').replace(/[^a-z0-9\s-]/g, '').trim().replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}

export function parseList(value) {
  if (Array.isArray(value)) return value.map((x) => String(x).trim()).filter(Boolean).slice(0, 30);
  if (typeof value === 'string') return value.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean).slice(0, 30);
  return [];
}

export function safeJson(text, fallback = []) {
  try {
    const v = JSON.parse(text);
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

export function isValidImageUrl(url = '') {
  return /^\/images\/[a-z0-9/_\-.]+\.(webp|jpg|jpeg|png|svg)$/i.test(url) || /^\/api\/images\/[a-f0-9-]+$/i.test(url) || /^https:\/\/[^\s"'<>]+$/i.test(url);
}

export function getClientIp(request) {
  return request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)) * 10) / 10;
}

export function validDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function addDays(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function dayDiff(start, end) {
  return Math.round((new Date(end + 'T00:00:00Z') - new Date(start + 'T00:00:00Z')) / 86400000);
}
