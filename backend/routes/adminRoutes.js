import AdminController from '../controllers/adminController.js';
import { fail } from '../views/response.js';

// /api/admin/stats, /api/admin/reviews and /api/admin/users
export async function adminRoutes(request, env, url) {
  const p = url.pathname;
  const m = request.method;
  if (!p.startsWith('/api/admin/')) return null;
  const seg = p.split('/').filter(Boolean);
  if (['destinations', 'articles'].includes(seg[2])) return null;
  if (!['stats', 'reviews', 'users'].includes(seg[2])) return fail(404, 'Not found.');

  if (p === '/api/admin/stats' && m === 'GET') return AdminController.stats(request, env);
  if (p === '/api/admin/reviews' && m === 'GET') return AdminController.listReviews(request, env, url);
  if (seg[2] === 'reviews' && seg.length === 4 && m === 'PATCH') return AdminController.updateReviewStatus(request, env, parseInt(seg[3], 10));
  if (p === '/api/admin/users' && m === 'GET') return AdminController.listUsers(request, env, url);
  if (seg[2] === 'users' && seg.length === 4 && m === 'PATCH') return AdminController.updateUser(request, env, parseInt(seg[3], 10));
  return fail(404, 'Not found.');
}
