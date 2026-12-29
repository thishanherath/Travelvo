// Public content controllers: meta, destinations, trails, articles and wishlist.
import { safeJson, nowIso } from '../lib/http.js';
import { CURATED_TRAILS, estimateRoute, evaluateSeason, formatDuration, getMonthContext } from '../lib/discovery.js';
import { authUser, requireUser } from '../middleware/auth.js';
import TaxonomyModel from '../models/TaxonomyModel.js';
import DestinationModel from '../models/DestinationModel.js';
import WishlistModel from '../models/WishlistModel.js';
import ReviewModel from '../models/ReviewModel.js';
import ArticleModel from '../models/ArticleModel.js';
import { json, fail } from '../views/response.js';
import { mapCard, reviewOut, destinationDetail, articleCard } from '../views/presenters.js';

const PublicController = {
  async meta(request, env) {
    const [cats, provs, dists, exps, stats] = await Promise.all([
      TaxonomyModel.metaCategories(env),
      TaxonomyModel.allProvinces(env),
      TaxonomyModel.allDistricts(env),
      TaxonomyModel.experienceRows(env),
      TaxonomyModel.metaStats(env)
    ]);
    const experiences = [...new Set(exps.flatMap((r) => safeJson(r.experiences, [])))].sort();
    return json({
      categories: cats.map((c) => ({ id: c.id, slug: c.slug, name: c.name, tagline: c.tagline, description: c.description, icon: c.icon, imageUrl: c.image_url, destinationCount: c.destination_count })),
      provinces: provs.map((pr) => ({ id: pr.id, slug: pr.slug, name: pr.name, districts: dists.filter((d) => d.province_id === pr.id).map((d) => ({ id: d.id, slug: d.slug, name: d.name })) })),
      experiences,
      stats: { destinations: stats.destinations, provinces: stats.provinces, reviews: stats.reviews }
    });
  },

  async listDestinations(request, env, url) {
    const q = url.searchParams;
    const search = (q.get('q') || '').trim().slice(0, 100);
    const limit = Math.min(Math.max(parseInt(q.get('limit') || '12', 10) || 12, 1), 48);
    const page = Math.max(parseInt(q.get('page') || '1', 10) || 1, 1);
    const rawMonth = q.get('month');
    const month = rawMonth ? parseInt(rawMonth, 10) : null;
    const lat = q.get('lat') !== null && q.get('lat') !== '' ? Number(q.get('lat')) : NaN;
    const lng = q.get('lng') !== null && q.get('lng') !== '' ? Number(q.get('lng')) : NaN;
    const radiusKm = q.get('radiusKm') ? Number(q.get('radiusKm')) : NaN;
    const { rows, total } = await DestinationModel.listPublished(env, {
      search,
      category: q.get('category'),
      province: q.get('province'),
      district: q.get('district'),
      experience: q.get('experience'),
      featured: q.get('featured') === '1',
      hidden: q.get('hidden') === '1',
      month,
      lat,
      lng,
      radiusKm,
      sort: q.get('sort'),
      limit,
      page
    });
    const user = await authUser(request, env);
    const saved = await WishlistModel.idsForUser(env, user?.id);
    return json({
      items: rows.map((r) => ({ ...mapCard(r), isWishlisted: saved.has(r.id) })),
      total, page, pages: Math.max(1, Math.ceil(total / limit)), limit,
      seasonContext: getMonthContext(month)
    });
  },

  async destinationDetail(request, env, slug) {
    const row = await DestinationModel.findBySlugPublished(env, slug);
    if (!row) return fail(404, 'Destination not found.');
    const user = await authUser(request, env);
    const [reviewRows, relatedRows, nearRows, saved] = await Promise.all([
      ReviewModel.listApprovedForDestination(env, row.id),
      DestinationModel.relatedCards(env, row.category_id, row.id),
      DestinationModel.nearbyPool(env, row.id),
      WishlistModel.idsForUser(env, user?.id)
    ]);
    const nearby = nearRows
      .map((r) => {
        const route = estimateRoute(row.latitude, row.longitude, r.latitude, r.longitude);
        return { ...mapCard(r), distanceKm: route.roadKm, route };
      })
      .sort((a, b) => a.route.roadKm - b.route.roadKm).slice(0, 6);
    let ownReview = null;
    if (user) {
      const own = await ReviewModel.findOwnForDestination(env, row.id, user.id);
      if (own) ownReview = reviewOut(own);
    }
    const currentMonth = new Date().getUTCMonth() + 1;
    const destination = {
      ...destinationDetail(row),
      season: evaluateSeason(row, currentMonth),
      isWishlisted: saved.has(row.id)
    };
    return json({
      destination,
      reviews: reviewRows.map(reviewOut),
      ownReview,
      related: relatedRows.map((r) => ({ ...mapCard(r), isWishlisted: saved.has(r.id) })),
      nearby
    });
  },

  async listTrails(request, env, url) {
    const rawMonth = url.searchParams.get('month');
    const month = rawMonth ? parseInt(rawMonth, 10) : null;
    const allSlugs = [...new Set(CURATED_TRAILS.flatMap((t) => t.stopSlugs))];
    const rows = await DestinationModel.findPublishedBySlugs(env, allSlugs);
    const bySlug = new Map(rows.map((r) => [r.slug, mapCard(r)]));

    let items = CURATED_TRAILS.map((t) => {
      const stops = t.stopSlugs.map((s) => bySlug.get(s)).filter(Boolean);
      let totalRoadKm = 0;
      let totalDriveMinutes = 0;
      for (let i = 1; i < stops.length; i++) {
        const leg = estimateRoute(stops[i - 1].latitude, stops[i - 1].longitude, stops[i].latitude, stops[i].longitude);
        totalRoadKm += leg.roadKm;
        totalDriveMinutes += leg.driveMinutes;
      }
      return {
        slug: t.slug,
        title: t.title,
        subtitle: t.subtitle,
        description: t.description,
        durationDays: t.durationDays,
        difficulty: t.difficulty,
        bestMonths: t.bestMonths,
        seasonTag: t.seasonTag,
        transport: t.transport,
        highlights: t.highlights,
        coverImage: stops[0]?.imageUrl || '/images/hero.webp',
        stopCount: stops.length,
        totalRoadKm,
        totalDriveLabel: formatDuration(totalDriveMinutes),
        stops: stops.map((s) => ({ id: s.id, slug: s.slug, name: s.name, district: s.district.name, imageUrl: s.imageUrl }))
      };
    });

    if (Number.isInteger(month) && month >= 1 && month <= 12) {
      items = items.filter((t) => t.bestMonths.includes(month));
    }
    return json({ items });
  },

  async trailDetail(request, env, slug) {
    const trail = CURATED_TRAILS.find((t) => t.slug === slug);
    if (!trail) return fail(404, 'Trail not found.');
    const user = await authUser(request, env);
    const [rows, saved] = await Promise.all([
      DestinationModel.findPublishedBySlugs(env, trail.stopSlugs),
      WishlistModel.idsForUser(env, user?.id)
    ]);
    let totalRoadKm = 0;
    let totalDriveMinutes = 0;
    const stops = rows.map((r, i) => {
      const card = { ...mapCard(r), isWishlisted: saved.has(r.id) };
      let legFromPrev = null;
      if (i > 0) {
        legFromPrev = estimateRoute(rows[i - 1].latitude, rows[i - 1].longitude, r.latitude, r.longitude);
        totalRoadKm += legFromPrev.roadKm;
        totalDriveMinutes += legFromPrev.driveMinutes;
      }
      return { ...card, stopNumber: i + 1, legFromPrev };
    });
    return json({
      trail: {
        ...trail,
        coverImage: stops[0]?.imageUrl || '/images/hero.webp',
        stopCount: stops.length,
        totalRoadKm,
        totalDriveMinutes,
        totalDriveLabel: formatDuration(totalDriveMinutes),
        stops
      }
    });
  },

  async listArticles(request, env) {
    const rows = await ArticleModel.listPublished(env);
    return json({ items: rows.map(articleCard) });
  },

  async articleDetail(request, env, slug) {
    const row = await ArticleModel.findPublishedBySlug(env, slug);
    if (!row) return fail(404, 'Article not found.');
    const others = await ArticleModel.othersPublished(env, row.id);
    return json({
      article: { id: row.id, slug: row.slug, title: row.title, excerpt: row.excerpt, content: row.content, imageUrl: row.image_url, authorName: row.author_name, category: row.category, readTime: row.read_time, createdAt: row.created_at, updatedAt: row.updated_at },
      related: others.map((a) => ({ slug: a.slug, title: a.title, excerpt: a.excerpt, imageUrl: a.image_url, category: a.category, readTime: a.read_time, createdAt: a.created_at }))
    });
  },

  async listWishlist(request, env) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    const rows = await WishlistModel.listForUser(env, user.id);
    return json({ items: rows.map((r) => ({ ...mapCard(r), isWishlisted: true })) });
  },

  async addToWishlist(request, env, destinationId) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    if (!Number.isFinite(destinationId)) return fail(400, 'Invalid destination.');
    const dest = await DestinationModel.findPublishedRef(env, destinationId);
    if (!dest) return fail(404, 'Destination not found.');
    await WishlistModel.add(env, user.id, destinationId, nowIso());
    return json({ saved: true }, 201);
  },

  async removeFromWishlist(request, env, destinationId) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    if (!Number.isFinite(destinationId)) return fail(400, 'Invalid destination.');
    await WishlistModel.remove(env, user.id, destinationId);
    return json({ saved: false });
  }
};

export default PublicController;
