// Public content controllers: meta, destinations, articles and wishlist.
import { safeJson, haversineKm, nowIso } from '../lib/http.js';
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
    const { rows, total } = await DestinationModel.listPublished(env, {
      search,
      category: q.get('category'),
      province: q.get('province'),
      district: q.get('district'),
      experience: q.get('experience'),
      featured: q.get('featured') === '1',
      hidden: q.get('hidden') === '1',
      sort: q.get('sort'),
      limit,
      page
    });
    const user = await authUser(request, env);
    const saved = await WishlistModel.idsForUser(env, user?.id);
    return json({
      items: rows.map((r) => ({ ...mapCard(r), isWishlisted: saved.has(r.id) })),
      total, page, pages: Math.max(1, Math.ceil(total / limit)), limit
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
      .map((r) => ({ ...mapCard(r), distanceKm: haversineKm(row.latitude, row.longitude, r.latitude, r.longitude) }))
      .sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 6);
    let ownReview = null;
    if (user) {
      const own = await ReviewModel.findOwnForDestination(env, row.id, user.id);
      if (own) ownReview = reviewOut(own);
    }
    const destination = { ...destinationDetail(row), isWishlisted: saved.has(row.id) };
    return json({
      destination,
      reviews: reviewRows.map(reviewOut),
      ownReview,
      related: relatedRows.map((r) => ({ ...mapCard(r), isWishlisted: saved.has(r.id) })),
      nearby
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
