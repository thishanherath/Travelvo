// API response helpers (the "view" layer).
export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers }
  });

export const fail = (status, error, extra = {}) => json({ error, ...extra }, status);
