// Destination queries for public browsing, detail pages and admin CRUD (MongoDB).
import { getDb, nextId, runResult } from '../db/index.js';
import { estimateRoute, evaluateSeason } from '../lib/discovery.js';

const escapeRegex = (s = '') => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const strip = (doc) => { if (!doc) return doc; const { _id, ...rest } = doc; return rest; };

// Add category, district, province and approved review summary fields to destination documents.
export async function attachCards(db, docs) {
  if (!docs || !docs.length) return [];
  const ids = docs.map((d) => d.id);
  const [cats, districts, provs, reviews] = await Promise.all([
    db.collection('categories').find({ id: { $in: [...new Set(docs.map((d) => d.category_id))] } }).toArray(),
    db.collection('districts').find({ id: { $in: [...new Set(docs.map((d) => d.district_id))] } }).toArray(),
    db.collection('provinces').find({}).toArray(),
    db.collection('reviews').aggregate([
      { $match: { destination_id: { $in: ids }, status: 'approved' } },
      { $group: { _id: '$destination_id', avg_rating: { $avg: '$rating' }, review_count: { $sum: 1 } } }
    ]).toArray()
  ]);
  const catMap = new Map(cats.map((c) => [c.id, c]));
  const distMap = new Map(districts.map((d) => [d.id, d]));
  const provMap = new Map(provs.map((p) => [p.id, p]));
  const revMap = new Map(reviews.map((r) => [r._id, r]));
  return docs.map((raw) => {
    const d = strip(raw);
    const c = catMap.get(d.category_id) || {};
    const ds = distMap.get(d.district_id) || {};
    const p = provMap.get(ds.province_id) || {};
    const r = revMap.get(d.id);
    return {
      ...d,
      category_id: d.category_id, category_name: c.name, category_slug: c.slug, category_icon: c.icon,
      district_id: d.district_id, district_name: ds.name, district_slug: ds.slug,
      province_id: p.id, province_name: p.name, province_slug: p.slug,
      avg_rating: r?.avg_rating || 0, review_count: r?.review_count || 0
    };
  });
}

function sortCards(rows, sort) {
  const byName = (a, b) => String(a.name).localeCompare(String(b.name), 'en', { sensitivity: 'base' });
  const copy = [...rows];
  if (sort === 'nearest') return copy.sort((a, b) => (a._route?.roadKm ?? Infinity) - (b._route?.roadKm ?? Infinity) || byName(a, b));
  if (sort === 'season') return copy.sort((a, b) => (b._season?.score ?? 0) - (a._season?.score ?? 0) || Number(b.popularity || 0) - Number(a.popularity || 0) || byName(a, b));
  if (sort === 'alpha') return copy.sort(byName);
  if (sort === 'newest') return copy.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)) || b.id - a.id);
  if (sort === 'rating') return copy.sort((a, b) => Number(b.avg_rating || 0) - Number(a.avg_rating || 0) || Number(b.review_count || 0) - Number(a.review_count || 0) || byName(a, b));
  return copy.sort((a, b) => Number(b.popularity || 0) - Number(a.popularity || 0) || byName(a, b));
}

function toDoc(d, ts) {
  return {
    name: d.name, category_id: d.categoryId, district_id: d.districtId, tagline: d.tagline || '',
    short_description: d.shortDescription, description: d.description, history: d.history || '', culture: d.culture || '',
    attractions: JSON.stringify(d.attractions), things_to_do: JSON.stringify(d.thingsToDo), best_time: d.bestTime || '',
    travel_tips: JSON.stringify(d.travelTips), safety_info: d.safetyInfo || '',
    entry_fee: d.entryFee ?? null, opening_hours: d.openingHours ?? null, info_verified: d.infoVerified,
    budget_low: d.budgetLow, budget_mid: d.budgetMid, budget_high: d.budgetHigh,
    latitude: d.latitude, longitude: d.longitude, image_url: d.imageUrl, gallery: JSON.stringify(d.gallery),
    featured: d.featured, hidden_gem: d.hiddenGem, popularity: d.popularity,
    experiences: JSON.stringify(d.experiences), is_published: d.isPublished, updated_at: ts
  };
}

const DestinationModel = {
  async countPublished(env) {
    return getDb().collection('destinations').countDocuments({ is_published: 1 });
  },

  async listPublished(env, { search, category, province, district, experience, featured, hidden, month, lat, lng, radiusKm, sort, limit, page }) {
    const db = getDb();
    const filter = { is_published: 1 };

    if (search) {
      const rx = { $regex: escapeRegex(String(search).toLowerCase()), $options: 'i' };
      const [cats, dists, provs] = await Promise.all([
        db.collection('categories').find({ name: rx }).toArray(),
        db.collection('districts').find({ name: rx }).toArray(),
        db.collection('provinces').find({ name: rx }).toArray()
      ]);
      const provinceDists = provs.length ? await db.collection('districts').find({ province_id: { $in: provs.map((p) => p.id) } }).toArray() : [];
      const districtIds = [...new Set([...dists.map((d) => d.id), ...provinceDists.map((d) => d.id)])];
      filter.$or = [
        { name: rx }, { tagline: rx }, { short_description: rx },
        { category_id: { $in: cats.map((c) => c.id) } }, { district_id: { $in: districtIds } }
      ];
    }

    if (category) {
      const cat = await db.collection('categories').findOne({ slug: category });
      if (!cat) return { rows: [], total: 0 };
      filter.category_id = cat.id;
    }

    let allowedDistricts = null;
    if (province) {
      const prov = await db.collection('provinces').findOne({ slug: province });
      if (!prov) return { rows: [], total: 0 };
      const ds = await db.collection('districts').find({ province_id: prov.id }).toArray();
      allowedDistricts = ds.map((d) => d.id);
    }
    if (district) {
      const dist = await db.collection('districts').findOne({ slug: district });
      if (!dist || (allowedDistricts && !allowedDistricts.includes(dist.id))) return { rows: [], total: 0 };
      allowedDistricts = [dist.id];
    }
    if (allowedDistricts) filter.district_id = { $in: allowedDistricts };
    if (experience) {
      const clean = String(experience).replace(/["%_]/g, '');
      filter.experiences = { $regex: `"${escapeRegex(clean)}"` };
    }
    if (featured) filter.featured = 1;
    if (hidden) filter.hidden_gem = 1;

    const docs = await db.collection('destinations').find(filter).toArray();
    let cards = await attachCards(db, docs);

    const monthNum = Number(month);
    const hasMonth = Number.isInteger(monthNum) && monthNum >= 1 && monthNum <= 12;
    if (hasMonth) {
      cards = cards
        .map((c) => ({ ...c, _season: evaluateSeason(c, monthNum) }))
        .filter((c) => c._season && c._season.score >= 2);
    }

    const hasGeo = Number.isFinite(lat) && Number.isFinite(lng);
    if (hasGeo) {
      cards = cards.map((c) => ({
        ...c,
        _route: Number.isFinite(c.latitude) && Number.isFinite(c.longitude) ? estimateRoute(lat, lng, c.latitude, c.longitude) : null
      }));
      if (Number.isFinite(radiusKm) && radiusKm > 0) {
        cards = cards.filter((c) => c._route && c._route.roadKm <= radiusKm);
      }
    }

    const effectiveSort = sort || (hasGeo ? 'nearest' : hasMonth ? 'season' : 'popular');
    cards = sortCards(cards, effectiveSort);
    const total = cards.length;
    const start = (page - 1) * limit;
    return { rows: cards.slice(start, start + limit), total };
  },

  async findPublishedBySlugs(env, slugs = []) {
    if (!slugs.length) return [];
    const db = getDb();
    const docs = await db.collection('destinations').find({ is_published: 1, slug: { $in: slugs } }).toArray();
    const cards = await attachCards(db, docs);
    const bySlug = new Map(cards.map((c) => [c.slug, c]));
    return slugs.map((s) => bySlug.get(s)).filter(Boolean);
  },

  async findBySlugPublished(env, slug) {
    const db = getDb();
    const doc = await db.collection('destinations').findOne({ slug, is_published: 1 });
    if (!doc) return null;
    const [card] = await attachCards(db, [doc]);
    return card;
  },

  async relatedCards(env, categoryId, excludeId) {
    const db = getDb();
    const docs = await db.collection('destinations').find({ is_published: 1, category_id: categoryId, id: { $ne: excludeId } }).sort({ popularity: -1 }).limit(4).toArray();
    return attachCards(db, docs);
  },

  async nearbyPool(env, excludeId) {
    const db = getDb();
    const docs = await db.collection('destinations').find({ is_published: 1, id: { $ne: excludeId } }).toArray();
    return attachCards(db, docs);
  },

  async findPublishedRef(env, id) {
    return strip(await getDb().collection('destinations').findOne({ id, is_published: 1 }, { projection: { _id: 0, id: 1 } }));
  },

  // Admin
  async adminList(env, q) {
    const db = getDb();
    let cards = await attachCards(db, await db.collection('destinations').find({}).toArray());
    if (q) {
      const term = q.toLowerCase();
      cards = cards.filter((d) => [d.name, d.district_name, d.category_name].some((v) => String(v || '').toLowerCase().includes(term)));
    }
    return cards.sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)) || b.id - a.id).slice(0, 300);
  },

  async findById(env, id) {
    return strip(await getDb().collection('destinations').findOne({ id }));
  },

  async uniqueSlug(env, base, excludeId = 0) {
    const col = getDb().collection('destinations');
    let slug = base || 'destination';
    let n = 1;
    for (;;) {
      const row = await col.findOne({ slug }, { projection: { id: 1 } });
      if (!row || row.id === excludeId) return slug;
      n += 1;
      slug = `${base}-${n}`;
    }
  },

  async create(env, slug, d, ts) {
    const id = await nextId('destinations');
    await getDb().collection('destinations').insertOne({ id, slug, ...toDoc(d, ts), created_at: ts });
    return runResult(id, 1);
  },

  async update(env, id, slug, d, ts) {
    const r = await getDb().collection('destinations').updateOne({ id }, { $set: { slug, ...toDoc(d, ts) } });
    return runResult(0, r.modifiedCount);
  },

  async remove(env, id, name) {
    const db = getDb();
    await db.collection('trip_items').updateMany(
      { destination_id: id, $or: [{ custom_title: '' }, { custom_title: null }, { custom_title: { $exists: false } }] },
      { $set: { custom_title: name } }
    );
    await db.collection('trip_items').updateMany({ destination_id: id }, { $set: { destination_id: null } });
    const r = await db.collection('destinations').deleteOne({ id });
    return runResult(0, r.deletedCount);
  }
};

export default DestinationModel;
