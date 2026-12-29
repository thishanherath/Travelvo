import TripController from '../controllers/tripController.js';
import { fail } from '../views/response.js';

export async function tripRoutes(request, env, url) {
  const p = url.pathname;
  const m = request.method;
  if (!p.startsWith('/api/trips')) return null;
  const seg = p.split('/').filter(Boolean);
  if (seg[1] !== 'trips') return null;

  if (seg.length === 2 && m === 'GET') return TripController.list(request, env);
  if (seg.length === 2 && m === 'POST') return TripController.create(request, env);

  const tripId = parseInt(seg[2], 10);
  if (seg.length < 3 || !Number.isFinite(tripId)) return fail(400, 'Invalid trip.');

  if (seg.length === 3 && m === 'GET') return TripController.detail(request, env, tripId);
  if (seg.length === 3 && m === 'PUT') return TripController.update(request, env, tripId);
  if (seg.length === 3 && m === 'DELETE') return TripController.remove(request, env, tripId);

  // POST /api/trips/:id/days/:dayNumber/items
  if (seg[3] === 'days' && seg[5] === 'items' && seg.length === 6 && m === 'POST') {
    return TripController.addItem(request, env, tripId, parseInt(seg[4], 10));
  }
  // DELETE or PATCH /api/trips/:id/items/:itemId
  if (seg[3] === 'items' && seg.length === 5 && (m === 'DELETE' || m === 'PATCH')) {
    const itemId = parseInt(seg[4], 10);
    if (m === 'DELETE') return TripController.removeItem(request, env, tripId, itemId);
    return TripController.updateItem(request, env, tripId, itemId);
  }
  // POST /api/trips/:id/reorder
  if (seg[3] === 'reorder' && seg.length === 4 && m === 'POST') return TripController.reorder(request, env, tripId);

  return fail(404, 'Not found.');
}
