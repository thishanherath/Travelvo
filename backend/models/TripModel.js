// Trip, day and itinerary item data access (MongoDB).
import { getDb, nextId, runResult } from '../db/index.js';
import { addDays } from '../lib/http.js';

const strip = (doc) => { if (!doc) return doc; const { _id, ...rest } = doc; return rest; };

const TripModel = {
  async getDetail(env, userId, tripId) {
    const db = getDb();
    const trip = strip(await db.collection('trips').findOne({ id: tripId, user_id: userId }));
    if (!trip) return null;
    const days = await db.collection('trip_days').find({ trip_id: trip.id }, { projection: { _id: 0 } }).sort({ day_number: 1 }).toArray();
    const dayIds = days.map((d) => d.id);
    const rawItems = dayIds.length ? await db.collection('trip_items').find({ trip_day_id: { $in: dayIds } }, { projection: { _id: 0 } }).sort({ position: 1, id: 1 }).toArray() : [];
    const destIds = [...new Set(rawItems.filter((i) => i.destination_id).map((i) => i.destination_id))];
    const dests = destIds.length ? await db.collection('destinations').find({ id: { $in: destIds } }).toArray() : [];
    const [cats, dists] = await Promise.all([
      db.collection('categories').find({}).toArray(),
      db.collection('districts').find({}).toArray()
    ]);
    const destMap = new Map(dests.map((d) => [d.id, d]));
    const catMap = new Map(cats.map((c) => [c.id, c]));
    const distMap = new Map(dists.map((d) => [d.id, d]));
    const formatted = days.map((day) => ({
      id: day.id,
      dayNumber: day.day_number,
      date: day.date,
      title: day.title || '',
      items: rawItems.filter((it) => it.trip_day_id === day.id).map((it) => {
        const d = it.destination_id ? destMap.get(it.destination_id) : null;
        return {
          id: it.id, notes: it.notes || '', position: it.position,
          destination: it.destination_id && d ? {
            id: d.id, slug: d.slug, name: d.name, imageUrl: d.image_url, shortDescription: d.short_description,
            district: distMap.get(d.district_id)?.name, category: { name: catMap.get(d.category_id)?.name, slug: catMap.get(d.category_id)?.slug },
            latitude: d.latitude, longitude: d.longitude, budget: { low: d.budget_low, mid: d.budget_mid, high: d.budget_high }
          } : null,
          customTitle: it.custom_title || (it.destination_id ? '' : 'Removed destination')
        };
      })
    }));
    return {
      id: trip.id, name: trip.name, startDate: trip.start_date, endDate: trip.end_date, notes: trip.notes || '',
      createdAt: trip.created_at, updatedAt: trip.updated_at, days: formatted,
      itemCount: formatted.reduce((n, d) => n + d.items.length, 0), dayCount: formatted.length
    };
  },

  async listByUser(env, userId) {
    const db = getDb();
    const trips = await db.collection('trips').find({ user_id: userId }, { projection: { _id: 0 } }).toArray();
    trips.sort((a, b) => String(b.start_date || b.created_at).localeCompare(String(a.start_date || a.created_at)) || b.id - a.id);
    const allDays = await db.collection('trip_days').find({ trip_id: { $in: trips.map((t) => t.id) } }, { projection: { _id: 0 } }).toArray();
    const allItems = await db.collection('trip_items').find({ trip_day_id: { $in: allDays.map((d) => d.id) } }, { projection: { _id: 0 } }).toArray();
    const items = [];
    for (const t of trips) {
      const days = allDays.filter((d) => d.trip_id === t.id);
      const dayIds = new Set(days.map((d) => d.id));
      const dayNumberById = new Map(days.map((d) => [d.id, d.day_number]));
      const tripItems = allItems
        .filter((it) => dayIds.has(it.trip_day_id))
        .sort((a, b) => (dayNumberById.get(a.trip_day_id) - dayNumberById.get(b.trip_day_id)) || (a.position - b.position) || (a.id - b.id));
      let coverImage = null;
      let coverName = null;
      if (tripItems.length) {
        const first = tripItems[0];
        const dest = first.destination_id ? await db.collection('destinations').findOne({ id: first.destination_id }, { projection: { _id: 0, name: 1, image_url: 1 } }) : null;
        coverImage = dest?.image_url || null;
        coverName = dest?.name || first.custom_title || null;
      }
      items.push({
        id: t.id, name: t.name, startDate: t.start_date, endDate: t.end_date, notes: t.notes || '',
        dayCount: days.length, itemCount: tripItems.length, coverImage, coverName, updatedAt: t.updated_at
      });
    }
    return items;
  },

  async create(env, { userId, name, startDate, endDate, notes, ts, dayCount }) {
    const db = getDb();
    const tripId = await nextId('trips');
    await db.collection('trips').insertOne({ id: tripId, user_id: userId, name, start_date: startDate, end_date: endDate, notes, created_at: ts, updated_at: ts });
    const days = [];
    for (let i = 0; i < dayCount; i++) {
      const id = await nextId('trip_days');
      days.push({ id, trip_id: tripId, day_number: i + 1, date: addDays(startDate, i), title: '' });
    }
    if (days.length) await db.collection('trip_days').insertMany(days);
    return tripId;
  },

  async findOwned(env, tripId, userId) {
    return strip(await getDb().collection('trips').findOne({ id: tripId, user_id: userId }));
  },

  async lastPlannedDay(env, tripId) {
    const db = getDb();
    const days = await db.collection('trip_days').find({ trip_id: tripId }, { projection: { _id: 0, id: 1, day_number: 1 } }).toArray();
    if (!days.length) return 0;
    const items = await db.collection('trip_items').find({ trip_day_id: { $in: days.map((d) => d.id) } }, { projection: { _id: 0, trip_day_id: 1 } }).toArray();
    const withItems = new Set(items.map((i) => i.trip_day_id));
    return days.filter((d) => withItems.has(d.id)).reduce((max, d) => Math.max(max, d.day_number), 0);
  },

  async daysForTrip(env, tripId) {
    return getDb().collection('trip_days').find({ trip_id: tripId }, { projection: { _id: 0, id: 1, day_number: 1 } }).sort({ day_number: 1 }).toArray();
  },

  async applyUpdate(env, tripId, { name, startDate, endDate, notes, ts, dayCount, existingDays }) {
    const db = getDb();
    for (let i = 1; i <= dayCount; i++) {
      const found = existingDays.find((d) => d.day_number === i);
      const date = addDays(startDate, i - 1);
      if (found) await db.collection('trip_days').updateOne({ id: found.id }, { $set: { date } });
      else {
        const id = await nextId('trip_days');
        await db.collection('trip_days').insertOne({ id, trip_id: tripId, day_number: i, date, title: '' });
      }
    }
    const extraDays = await db.collection('trip_days').find({ trip_id: tripId, day_number: { $gt: dayCount } }, { projection: { _id: 0, id: 1 } }).toArray();
    if (extraDays.length) {
      await db.collection('trip_items').deleteMany({ trip_day_id: { $in: extraDays.map((d) => d.id) } });
      await db.collection('trip_days').deleteMany({ trip_id: tripId, day_number: { $gt: dayCount } });
    }
    await db.collection('trips').updateOne({ id: tripId }, { $set: { name, start_date: startDate, end_date: endDate, notes, updated_at: ts } });
  },

  async remove(env, tripId, userId) {
    const db = getDb();
    const trip = await db.collection('trips').findOne({ id: tripId, user_id: userId }, { projection: { _id: 0, id: 1 } });
    if (!trip) return runResult(0, 0);
    const days = await db.collection('trip_days').find({ trip_id: tripId }, { projection: { _id: 0, id: 1 } }).toArray();
    if (days.length) await db.collection('trip_items').deleteMany({ trip_day_id: { $in: days.map((d) => d.id) } });
    await db.collection('trip_days').deleteMany({ trip_id: tripId });
    const r = await db.collection('trips').deleteOne({ id: tripId, user_id: userId });
    return runResult(0, r.deletedCount);
  },

  async findDay(env, tripId, dayNumber, userId) {
    const db = getDb();
    const trip = await db.collection('trips').findOne({ id: tripId, user_id: userId }, { projection: { _id: 0, id: 1 } });
    if (!trip) return null;
    return strip(await db.collection('trip_days').findOne({ trip_id: tripId, day_number: dayNumber }));
  },

  async findDayByNumber(env, tripId, dayNumber) {
    return strip(await getDb().collection('trip_days').findOne({ trip_id: tripId, day_number: dayNumber }, { projection: { _id: 0, id: 1 } }));
  },

  async findPublishedDestination(env, destinationId) {
    return strip(await getDb().collection('destinations').findOne({ id: destinationId, is_published: 1 }, { projection: { _id: 0, id: 1, name: 1 } }));
  },

  async findDuplicate(env, dayId, destinationId) {
    return strip(await getDb().collection('trip_items').findOne({ trip_day_id: dayId, destination_id: destinationId }, { projection: { _id: 0, id: 1 } }));
  },

  async maxPosition(env, dayId) {
    const row = await getDb().collection('trip_items').find({ trip_day_id: dayId }).sort({ position: -1 }).limit(1).toArray();
    return row[0]?.position || 0;
  },

  async insertItem(env, dayId, destinationId, notes, position, ts) {
    const id = await nextId('trip_items');
    await getDb().collection('trip_items').insertOne({ id, trip_day_id: dayId, destination_id: destinationId, custom_title: '', notes, position, created_at: ts });
    return runResult(id, 1);
  },

  async touch(env, tripId, ts) {
    const r = await getDb().collection('trips').updateOne({ id: tripId }, { $set: { updated_at: ts } });
    return runResult(0, r.modifiedCount);
  },

  async findItem(env, itemId, tripId, userId) {
    const db = getDb();
    const trip = await db.collection('trips').findOne({ id: tripId, user_id: userId }, { projection: { _id: 0, id: 1 } });
    if (!trip) return null;
    const days = await db.collection('trip_days').find({ trip_id: tripId }, { projection: { _id: 0, id: 1 } }).toArray();
    const item = await db.collection('trip_items').findOne({ id: itemId, trip_day_id: { $in: days.map((d) => d.id) } });
    return item ? strip({ ...item, trip_id: tripId }) : null;
  },

  async removeItem(env, itemId) {
    const r = await getDb().collection('trip_items').deleteOne({ id: itemId });
    return runResult(0, r.deletedCount);
  },

  async updateItem(env, itemId, notes, dayId, position) {
    const r = await getDb().collection('trip_items').updateOne({ id: itemId }, { $set: { notes, trip_day_id: dayId, position } });
    return runResult(0, r.modifiedCount);
  },

  async itemsForDay(env, dayId) {
    return getDb().collection('trip_items').find({ trip_day_id: dayId }, { projection: { _id: 0, id: 1 } }).toArray();
  },

  async repositionItems(env, ids) {
    if (!ids.length) return;
    await getDb().collection('trip_items').bulkWrite(ids.map((id, index) => ({
      updateOne: { filter: { id }, update: { $set: { position: index + 1 } } }
    })));
  }
};

export default TripModel;
