import AdminContentController from '../controllers/adminContentController.js';
import { fail } from '../views/response.js';

// /api/admin/destinations, /api/admin/articles and /api/admin/{categories,provinces,districts}
export async function adminContentRoutes(request, env, url) {
  const p = url.pathname;
  const m = request.method;
  if (!p.startsWith('/api/admin/')) return null;
  const seg = p.split('/').filter(Boolean);
  const resource = seg[2];
  if (!['destinations', 'articles', 'categories', 'provinces', 'districts'].includes(resource)) return null;
  const id = parseInt(seg[3] || '', 10);

  if (resource === 'destinations') {
    if (seg.length === 3 && m === 'GET') return AdminContentController.listDestinations(request, env, url);
    if (seg.length === 3 && m === 'POST') return AdminContentController.createDestination(request, env);
    if (seg.length === 4 && m === 'GET') return AdminContentController.getDestination(request, env, id);
    if (seg.length === 4 && m === 'PUT') return AdminContentController.updateDestination(request, env, id);
    if (seg.length === 4 && m === 'DELETE') return AdminContentController.deleteDestination(request, env, id);
    return fail(404, 'Not found.');
  }

  if (resource === 'articles') {
    if (seg.length === 3 && m === 'GET') return AdminContentController.listArticles(request, env);
    if (seg.length === 3 && m === 'POST') return AdminContentController.createArticle(request, env);
    if (seg.length === 4 && m === 'PUT') return AdminContentController.updateArticle(request, env, id);
    if (seg.length === 4 && m === 'DELETE') return AdminContentController.deleteArticle(request, env, id);
    return fail(404, 'Not found.');
  }

  if (seg.length === 4 && !Number.isFinite(id)) return fail(404, 'Not found.');

  if (resource === 'categories') {
    if (seg.length === 3 && m === 'POST') return AdminContentController.createCategory(request, env);
    if (seg.length === 4 && m === 'PATCH') return AdminContentController.updateCategory(request, env, id);
    if (seg.length === 4 && m === 'DELETE') return AdminContentController.deleteCategory(request, env, id);
    return fail(404, 'Not found.');
  }
  if (resource === 'provinces') {
    if (seg.length === 3 && m === 'POST') return AdminContentController.createProvince(request, env);
    if (seg.length === 4 && m === 'PATCH') return AdminContentController.updateProvince(request, env, id);
    if (seg.length === 4 && m === 'DELETE') return AdminContentController.deleteProvince(request, env, id);
    return fail(404, 'Not found.');
  }
  if (resource === 'districts') {
    if (seg.length === 3 && m === 'POST') return AdminContentController.createDistrict(request, env);
    if (seg.length === 4 && m === 'PATCH') return AdminContentController.updateDistrict(request, env, id);
    if (seg.length === 4 && m === 'DELETE') return AdminContentController.deleteDistrict(request, env, id);
    return fail(404, 'Not found.');
  }
  return null;
}
