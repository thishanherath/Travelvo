import PublicController from '../controllers/publicController.js';

export async function publicRoutes(request, env, url) {
  const p = url.pathname;
  const m = request.method;
  const seg = p.split('/').filter(Boolean);

  if (p === '/api/meta' && m === 'GET') return PublicController.meta(request, env, url);
  if (p === '/api/destinations' && m === 'GET') return PublicController.listDestinations(request, env, url);
  if (seg[1] === 'destinations' && seg.length === 3 && m === 'GET') {
    return PublicController.destinationDetail(request, env, decodeURIComponent(seg[2]));
  }
  if (p === '/api/articles' && m === 'GET') return PublicController.listArticles(request, env, url);
  if (seg[1] === 'articles' && seg.length === 3 && m === 'GET') {
    return PublicController.articleDetail(request, env, decodeURIComponent(seg[2]));
  }
  if (p === '/api/trails' && m === 'GET') return PublicController.listTrails(request, env, url);
  if (seg[1] === 'trails' && seg.length === 3 && m === 'GET') {
    return PublicController.trailDetail(request, env, decodeURIComponent(seg[2]));
  }

  if (p === '/api/wishlist' && m === 'GET') return PublicController.listWishlist(request, env);
  if (seg[1] === 'wishlist') {
    const id = parseInt(seg[2] || '', 10);
    if (m === 'POST') return PublicController.addToWishlist(request, env, id);
    if (m === 'DELETE') return PublicController.removeFromWishlist(request, env, id);
  }
  return null;
}
