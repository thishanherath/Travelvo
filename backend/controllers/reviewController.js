// Review create/edit/delete controllers.
import { readJson, str, isValidImageUrl, nowIso } from '../lib/http.js';
import { limitOrFail } from '../middleware/rateLimit.js';
import { requireUser } from '../middleware/auth.js';
import DestinationModel from '../models/DestinationModel.js';
import ReviewModel from '../models/ReviewModel.js';
import { json, fail } from '../views/response.js';
import { reviewOut } from '../views/presenters.js';

const intRating = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : 0;
};

function validateReview(body) {
  const errors = {};
  const rating = intRating(body.rating);
  const title = str(body.title, 100);
  const text = str(body.body, 2000);
  const images = Array.isArray(body.images) ? body.images.map((x) => str(x, 500)).filter(Boolean).slice(0, 4) : [];
  if (!rating) errors.rating = 'Choose a rating from 1 to 5 stars.';
  if (title.length < 3) errors.title = 'Add a short title (at least 3 characters).';
  if (text.length < 15) errors.body = 'Tell other travellers a little more (at least 15 characters).';
  if (images.some((i) => !isValidImageUrl(i))) errors.images = 'One or more photo links are not valid.';
  return { errors, rating, title, text, images };
}

const ReviewController = {
  async create(request, env, destinationId) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    const limited = await limitOrFail(env, `review:${user.id}`, 10, 3600);
    if (limited) return limited;
    const dest = Number.isFinite(destinationId) ? await DestinationModel.findPublishedRef(env, destinationId) : null;
    if (!dest) return fail(404, 'Destination not found.');
    const body = await readJson(request);
    if (!body) return fail(400, 'Invalid request body.');
    const { errors, rating, title, text, images } = validateReview(body);
    if (Object.keys(errors).length) return fail(422, 'Please check the highlighted fields.', { fields: errors });
    if (await ReviewModel.findByDestinationAndUser(env, dest.id, user.id)) {
      return fail(409, 'You have already reviewed this destination. Edit your review instead.');
    }
    let result;
    try {
      result = await ReviewModel.create(env, dest.id, user.id, { rating, title, text, images }, nowIso());
    } catch {
      return fail(409, 'You have already reviewed this destination. Edit your review instead.');
    }
    const row = await ReviewModel.findWithUser(env, result.meta.last_row_id);
    return json({ review: reviewOut(row) }, 201);
  },

  async update(request, env, id) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    const row = Number.isFinite(id) ? await ReviewModel.findById(env, id) : null;
    if (!row) return fail(404, 'Review not found.');
    if (!(row.user_id === user.id || user.role === 'admin')) return fail(403, 'You can only change your own review.');
    const body = await readJson(request);
    if (!body) return fail(400, 'Invalid request body.');
    const { errors, rating, title, text, images } = validateReview(body);
    if (Object.keys(errors).length) return fail(422, 'Please check the highlighted fields.', { fields: errors });
    const status = row.user_id === user.id && row.status === 'rejected' ? 'pending' : row.status;
    await ReviewModel.update(env, id, { rating, title, text, images, status }, nowIso());
    return json({ review: { id, rating, title, body: text, images, status } });
  },

  async remove(request, env, id) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    const row = Number.isFinite(id) ? await ReviewModel.findById(env, id) : null;
    if (!row) return fail(404, 'Review not found.');
    if (!(row.user_id === user.id || user.role === 'admin')) return fail(403, 'You can only change your own review.');
    await ReviewModel.remove(env, id);
    return json({ ok: true });
  }
};

export default ReviewController;
