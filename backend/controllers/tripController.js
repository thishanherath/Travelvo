// Travel planner controllers.
import { readJson, str, int, nowIso, validDate, dayDiff } from '../lib/http.js';
import { requireUser } from '../middleware/auth.js';
import TripModel from '../models/TripModel.js';
import { json, fail } from '../views/response.js';

function validateTrip(body) {
  const errors = {};
  const name = str(body.name, 80);
  const startDate = str(body.startDate, 10);
  const endDate = str(body.endDate, 10);
  const notes = str(body.notes, 1500);
  if (name.length < 2) errors.name = 'Give your trip a name (at least 2 characters).';
  if (!validDate(startDate)) errors.startDate = 'Choose a start date.';
  if (!validDate(endDate)) errors.endDate = 'Choose an end date.';
  if (validDate(startDate) && validDate(endDate)) {
    const span = dayDiff(startDate, endDate);
    if (span < 0) errors.endDate = 'The end date must be on or after the start date.';
    if (span > 29) errors.endDate = 'Trips can be up to 30 days long.';
  }
  return { errors, name, startDate, endDate, notes };
}

const TripController = {
  async list(request, env) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    return json({ items: await TripModel.listByUser(env, user.id) });
  },

  async create(request, env) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    const body = await readJson(request);
    if (!body) return fail(400, 'Invalid request body.');
    const { errors, name, startDate, endDate, notes } = validateTrip(body);
    if (Object.keys(errors).length) return fail(422, 'Please check the highlighted fields.', { fields: errors });
    const tripId = await TripModel.create(env, {
      userId: user.id, name, startDate, endDate, notes, ts: nowIso(), dayCount: dayDiff(startDate, endDate) + 1
    });
    return json({ trip: await TripModel.getDetail(env, user.id, tripId) }, 201);
  },

  async detail(request, env, tripId) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    const trip = await TripModel.getDetail(env, user.id, tripId);
    return trip ? json({ trip }) : fail(404, 'Trip not found.');
  },

  async update(request, env, tripId) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    if (!(await TripModel.findOwned(env, tripId, user.id))) return fail(404, 'Trip not found.');
    const body = await readJson(request);
    if (!body) return fail(400, 'Invalid request body.');
    const { errors, name, startDate, endDate, notes } = validateTrip(body);
    if (Object.keys(errors).length) return fail(422, 'Please check the highlighted fields.', { fields: errors });
    const newDays = dayDiff(startDate, endDate) + 1;
    const lastPlanned = await TripModel.lastPlannedDay(env, tripId);
    if (lastPlanned > newDays) return fail(409, `This trip has plans on day ${lastPlanned}. Remove those plans before shortening the trip.`);
    const existingDays = await TripModel.daysForTrip(env, tripId);
    await TripModel.applyUpdate(env, tripId, { name, startDate, endDate, notes, ts: nowIso(), dayCount: newDays, existingDays });
    return json({ trip: await TripModel.getDetail(env, user.id, tripId) });
  },

  async remove(request, env, tripId) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    const result = await TripModel.remove(env, tripId, user.id);
    if (!result.meta.changes) return fail(404, 'Trip not found.');
    return json({ ok: true });
  },

  async addItem(request, env, tripId, dayNumber) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    const day = await TripModel.findDay(env, tripId, dayNumber, user.id);
    if (!day) return fail(404, 'Trip day not found.');
    const body = await readJson(request);
    if (!body) return fail(400, 'Invalid request body.');
    const destinationId = parseInt(body.destinationId, 10);
    const notes = str(body.notes, 500);
    const dest = Number.isFinite(destinationId) ? await TripModel.findPublishedDestination(env, destinationId) : null;
    if (!dest) return fail(404, 'Destination not found.');
    if (await TripModel.findDuplicate(env, day.id, dest.id)) return fail(409, `${dest.name} is already planned for day ${dayNumber}.`);
    const position = (await TripModel.maxPosition(env, day.id)) + 1;
    await TripModel.insertItem(env, day.id, dest.id, notes, position, nowIso());
    await TripModel.touch(env, tripId, nowIso());
    return json({ trip: await TripModel.getDetail(env, user.id, tripId) }, 201);
  },

  async removeItem(request, env, tripId, itemId) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    const item = await TripModel.findItem(env, itemId, tripId, user.id);
    if (!item) return fail(404, 'Trip item not found.');
    await TripModel.removeItem(env, itemId);
    await TripModel.touch(env, tripId, nowIso());
    return json({ trip: await TripModel.getDetail(env, user.id, tripId) });
  },

  async updateItem(request, env, tripId, itemId) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    const item = await TripModel.findItem(env, itemId, tripId, user.id);
    if (!item) return fail(404, 'Trip item not found.');
    const body = await readJson(request);
    if (!body) return fail(400, 'Invalid request body.');
    const notes = body.notes === undefined ? item.notes : str(body.notes, 500);
    let dayId = item.trip_day_id;
    let position = item.position;
    if (body.dayNumber !== undefined && int(body.dayNumber, 0) !== 0) {
      const dayNumber = int(body.dayNumber, 0);
      const day = await TripModel.findDayByNumber(env, tripId, dayNumber);
      if (!day) return fail(404, 'Target day not found.');
      if (day.id !== item.trip_day_id) {
        if (item.destination_id && (await TripModel.findDuplicate(env, day.id, item.destination_id))) {
          return fail(409, 'That destination is already planned for the selected day.');
        }
        dayId = day.id;
        position = (await TripModel.maxPosition(env, day.id)) + 1;
      }
    }
    await TripModel.updateItem(env, itemId, notes, dayId, position);
    await TripModel.touch(env, tripId, nowIso());
    return json({ trip: await TripModel.getDetail(env, user.id, tripId) });
  },

  async reorder(request, env, tripId) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    const body = await readJson(request);
    const day = body ? await TripModel.findDay(env, tripId, int(body.dayNumber, 0), user.id) : null;
    if (!day) return fail(404, 'Trip day not found.');
    const ids = Array.isArray(body.itemIds) ? body.itemIds.map((x) => int(x, 0)).filter(Boolean) : [];
    const existing = await TripModel.itemsForDay(env, day.id);
    const set = new Set(existing.map((r) => r.id));
    if (ids.length !== set.size || ids.some((id) => !set.has(id))) return fail(422, 'Item list does not match this day.');
    await TripModel.repositionItems(env, ids);
    return json({ trip: await TripModel.getDetail(env, user.id, tripId) });
  }
};

export default TripController;
