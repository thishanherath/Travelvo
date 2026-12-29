import ReviewController from '../controllers/reviewController.js';

export async function reviewRoutes(request, env, url) {
  const m = request.method;
  const seg = url.pathname.split('/').filter(Boolean);

  // POST /api/destinations/:id/reviews
  if (seg[1] === 'destinations' && seg.length === 4 && seg[3] === 'reviews' && m === 'POST') {
    return ReviewController.create(request, env, parseInt(seg[2], 10));
  }
  // PATCH or DELETE /api/reviews/:id
  if (seg[1] === 'reviews' && seg.length === 3 && ['PATCH', 'DELETE'].includes(m)) {
    const id = parseInt(seg[2], 10);
    if (m === 'DELETE') return ReviewController.remove(request, env, id);
    return ReviewController.update(request, env, id);
  }
  return null;
}
