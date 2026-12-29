// Admin content controllers: destinations, articles and taxonomy.
import { readJson, str, int, boolInt, slugify, parseList, isValidImageUrl, nowIso } from '../lib/http.js';
import { requireAdmin } from '../middleware/auth.js';
import DestinationModel from '../models/DestinationModel.js';
import ArticleModel from '../models/ArticleModel.js';
import TaxonomyModel from '../models/TaxonomyModel.js';
import { json, fail } from '../views/response.js';
import { mapCard, adminDestination, adminArticle } from '../views/presenters.js';

async function validateDestination(env, body, existing = null) {
  const errors = {};
  const v = (key, fallback) => (body[key] === undefined && existing ? fallback : body[key]);
  const name = str(v('name', existing?.name), 90);
  const categoryId = int(v('categoryId', existing?.categoryId), 0);
  const districtId = int(v('districtId', existing?.districtId), 0);
  const shortDescription = str(v('shortDescription', existing?.shortDescription), 400);
  const description = str(v('description', existing?.description), 6000);
  const imageUrl = str(v('imageUrl', existing?.imageUrl), 600);
  const latitude = Number(v('latitude', existing?.latitude));
  const longitude = Number(v('longitude', existing?.longitude));
  if (name.length < 2) errors.name = 'Name is required.';
  if (shortDescription.length < 10) errors.shortDescription = 'Write a short description (at least 10 characters).';
  if (description.length < 20) errors.description = 'Write a full description (at least 20 characters).';
  if (!imageUrl || !isValidImageUrl(imageUrl)) errors.imageUrl = 'Add a cover image URL or upload a photo.';
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) errors.latitude = 'Latitude must be between -90 and 90.';
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) errors.longitude = 'Longitude must be between -180 and 180.';
  const [cat, dist] = await Promise.all([
    categoryId ? TaxonomyModel.findCategoryById(env, categoryId) : null,
    districtId ? TaxonomyModel.findDistrictById(env, districtId) : null
  ]);
  if (!cat) errors.categoryId = 'Choose a category.';
  if (!dist) errors.districtId = 'Choose a district.';
  const gallery = [...new Set([imageUrl, ...parseList(v('gallery', existing?.gallery))].filter((x) => isValidImageUrl(x)))].slice(0, 12);
  const data = {
    name, categoryId, districtId, tagline: str(v('tagline', existing?.tagline), 160),
    shortDescription, description, history: str(v('history', existing?.history), 5000), culture: str(v('culture', existing?.culture), 5000),
    attractions: parseList(v('attractions', existing?.attractions)), thingsToDo: parseList(v('thingsToDo', existing?.thingsToDo)),
    bestTime: str(v('bestTime', existing?.bestTime), 400), travelTips: parseList(v('travelTips', existing?.travelTips)),
    safetyInfo: str(v('safetyInfo', existing?.safetyInfo), 2000),
    entryFee: str(v('entryFee', existing?.entryFee), 300) || null, openingHours: str(v('openingHours', existing?.openingHours), 300) || null,
    infoVerified: boolInt(v('infoVerified', existing?.infoVerified)),
    budgetLow: Math.max(0, int(v('budgetLow', existing?.budgetLow ?? 6500), 6500)),
    budgetMid: Math.max(0, int(v('budgetMid', existing?.budgetMid ?? 15000), 15000)),
    budgetHigh: Math.max(0, int(v('budgetHigh', existing?.budgetHigh ?? 32000), 32000)),
    latitude: Math.round(latitude * 100000) / 100000, longitude: Math.round(longitude * 100000) / 100000,
    imageUrl, gallery, featured: boolInt(v('featured', existing?.featured)), hiddenGem: boolInt(v('hiddenGem', existing?.hiddenGem)),
    popularity: Math.min(100, Math.max(0, int(v('popularity', existing?.popularity ?? 50), 50))),
    experiences: parseList(v('experiences', existing?.experiences)), isPublished: boolInt(v('isPublished', existing?.isPublished ?? 1))
  };
  return { errors, data };
}

function validateArticle(body) {
  const title = str(body.title, 140);
  const excerpt = str(body.excerpt, 400);
  const content = str(body.content, 30000);
  const imageUrl = str(body.imageUrl, 600);
  const errors = {};
  if (title.length < 4) errors.title = 'Title is required.';
  if (excerpt.length < 10) errors.excerpt = 'Write a short excerpt.';
  if (content.length < 50) errors.content = 'Write the story (at least 50 characters).';
  if (!imageUrl || !isValidImageUrl(imageUrl)) errors.imageUrl = 'Add a cover image.';
  return {
    errors,
    data: {
      title, excerpt, content, imageUrl,
      authorName: str(body.authorName, 80) || 'LankaExplore Editorial',
      category: str(body.category, 40) || 'Guides',
      readTime: Math.max(1, Math.min(60, int(body.readTime, 5))),
      published: boolInt(body.published ?? 1)
    }
  };
}

const AdminContentController = {
  // Destinations
  async listDestinations(request, env, url) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const q = (url.searchParams.get('q') || '').trim().toLowerCase().slice(0, 80);
    const rows = await DestinationModel.adminList(env, q);
    return json({ items: rows.map(mapCard) });
  },

  async createDestination(request, env) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const body = await readJson(request);
    if (!body) return fail(400, 'Invalid request body.');
    const { errors, data } = await validateDestination(env, body);
    if (Object.keys(errors).length) return fail(422, 'Please check the highlighted fields.', { fields: errors });
    const slug = await DestinationModel.uniqueSlug(env, slugify(str(body.slug, 80) || data.name));
    const result = await DestinationModel.create(env, slug, data, nowIso());
    const row = await DestinationModel.findById(env, result.meta.last_row_id);
    return json({ destination: adminDestination(row) }, 201);
  },

  async getDestination(request, env, id) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const row = await DestinationModel.findById(env, id);
    return row ? json({ destination: adminDestination(row) }) : fail(404, 'Destination not found.');
  },

  async updateDestination(request, env, id) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const existingRow = await DestinationModel.findById(env, id);
    if (!existingRow) return fail(404, 'Destination not found.');
    const body = await readJson(request);
    if (!body) return fail(400, 'Invalid request body.');
    const { errors, data } = await validateDestination(env, body, adminDestination(existingRow));
    if (Object.keys(errors).length) return fail(422, 'Please check the highlighted fields.', { fields: errors });
    const slug = await DestinationModel.uniqueSlug(env, slugify(str(body.slug, 80) || existingRow.slug), id);
    await DestinationModel.update(env, id, slug, data, nowIso());
    const row = await DestinationModel.findById(env, id);
    return json({ destination: adminDestination(row) });
  },

  async deleteDestination(request, env, id) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const existing = await DestinationModel.findById(env, id);
    if (!existing) return fail(404, 'Destination not found.');
    await DestinationModel.remove(env, id, existing.name);
    return json({ ok: true });
  },

  // Articles
  async listArticles(request, env) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const rows = await ArticleModel.listAll(env);
    return json({ items: rows.map(adminArticle) });
  },

  async createArticle(request, env) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const body = await readJson(request);
    if (!body) return fail(400, 'Invalid request body.');
    const { errors, data } = validateArticle(body);
    if (Object.keys(errors).length) return fail(422, 'Please check the highlighted fields.', { fields: errors });
    data.slug = await ArticleModel.uniqueSlug(env, slugify(str(body.slug, 100) || data.title));
    const result = await ArticleModel.create(env, data, nowIso());
    const row = await ArticleModel.findById(env, result.meta.last_row_id);
    return json({ article: adminArticle(row) }, 201);
  },

  async updateArticle(request, env, id) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const existing = await ArticleModel.findById(env, id);
    if (!existing) return fail(404, 'Article not found.');
    const body = await readJson(request);
    if (!body) return fail(400, 'Invalid request body.');
    const { errors, data } = validateArticle(body);
    if (Object.keys(errors).length) return fail(422, 'Please check the highlighted fields.', { fields: errors });
    data.slug = await ArticleModel.uniqueSlug(env, slugify(str(body.slug, 100) || existing.slug), id);
    await ArticleModel.update(env, id, data, nowIso());
    return json({ article: adminArticle(await ArticleModel.findById(env, id)) });
  },

  async deleteArticle(request, env, id) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const existing = await ArticleModel.findById(env, id);
    if (!existing) return fail(404, 'Article not found.');
    await ArticleModel.remove(env, id);
    return json({ ok: true });
  },

  // Categories
  async createCategory(request, env) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const body = await readJson(request);
    if (!body) return fail(400, 'Invalid request body.');
    const name = str(body.name, 80);
    const errors = {};
    if (name.length < 2) errors.name = 'Category name is required.';
    const slug = slugify(str(body.slug, 80) || name);
    if (!slug) errors.slug = 'Slug is required.';
    if (Object.keys(errors).length) return fail(422, 'Please check the highlighted fields.', { fields: errors });
    if (await TaxonomyModel.categorySlugExists(env, slug)) return fail(409, 'A category with this slug already exists.');
    const image = str(body.imageUrl, 600) || '/images/destinations/sigiriya.webp';
    if (!isValidImageUrl(image)) return fail(422, 'Invalid image URL.');
    const r = await TaxonomyModel.createCategory(env, {
      slug, name, tagline: str(body.tagline, 160), description: str(body.description, 600),
      icon: str(body.icon, 40) || 'compass', image, sortOrder: int(body.sortOrder, 99), ts: nowIso()
    });
    return json({ category: await TaxonomyModel.findCategoryById(env, r.meta.last_row_id) }, 201);
  },

  async updateCategory(request, env, id) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const existing = await TaxonomyModel.findCategoryById(env, id);
    if (!existing) return fail(404, 'Category not found.');
    const body = await readJson(request);
    if (!body) return fail(400, 'Invalid request body.');
    const name = str(body.name ?? existing.name, 80);
    const image = str(body.imageUrl ?? existing.image_url, 600);
    if (name.length < 2) return fail(422, 'Category name is required.');
    if (!isValidImageUrl(image)) return fail(422, 'Invalid image URL.');
    await TaxonomyModel.updateCategory(env, id, {
      name, tagline: str(body.tagline ?? existing.tagline, 160), description: str(body.description ?? existing.description, 600),
      icon: str(body.icon ?? existing.icon, 40) || 'compass', image,
      sortOrder: int(body.sortOrder ?? existing.sort_order, existing.sort_order), ts: nowIso()
    });
    return json({ category: await TaxonomyModel.findCategoryById(env, id) });
  },

  async deleteCategory(request, env, id) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const existing = await TaxonomyModel.findCategoryById(env, id);
    if (!existing) return fail(404, 'Category not found.');
    const used = await TaxonomyModel.countDestinationsInCategory(env, id);
    if (used > 0) return fail(409, `Move or delete the ${used} destination(s) in this category first.`);
    await TaxonomyModel.deleteCategory(env, id);
    return json({ ok: true });
  },

  // Provinces
  async createProvince(request, env) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const body = await readJson(request);
    const name = str(body?.name, 60);
    if (name.length < 2) return fail(422, 'Province name is required.');
    const slug = slugify(str(body.slug, 60) || name);
    if (await TaxonomyModel.provinceSlugExists(env, slug)) return fail(409, 'A province with this slug already exists.');
    const r = await TaxonomyModel.createProvince(env, slug, name);
    return json({ province: { id: r.meta.last_row_id, slug, name } }, 201);
  },

  async updateProvince(request, env, id) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const existing = await TaxonomyModel.findProvinceById(env, id);
    if (!existing) return fail(404, 'Province not found.');
    const body = await readJson(request);
    const name = str(body?.name, 60);
    if (name.length < 2) return fail(422, 'Province name is required.');
    await TaxonomyModel.updateProvince(env, id, name);
    return json({ province: { id, slug: existing.slug, name } });
  },

  async deleteProvince(request, env, id) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const existing = await TaxonomyModel.findProvinceById(env, id);
    if (!existing) return fail(404, 'Province not found.');
    const used = await TaxonomyModel.countDistrictsInProvince(env, id);
    if (used > 0) return fail(409, `Move or delete its ${used} district(s) first.`);
    await TaxonomyModel.deleteProvince(env, id);
    return json({ ok: true });
  },

  // Districts
  async createDistrict(request, env) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const body = await readJson(request);
    const name = str(body?.name, 60);
    const provinceId = int(body?.provinceId, 0);
    if (name.length < 2) return fail(422, 'District name is required.');
    if (!(await TaxonomyModel.findProvinceById(env, provinceId))) return fail(422, 'Choose a province.');
    const slug = slugify(str(body.slug, 60) || name);
    if (await TaxonomyModel.districtSlugExists(env, slug)) return fail(409, 'A district with this slug already exists.');
    const r = await TaxonomyModel.createDistrict(env, slug, name, provinceId);
    return json({ district: { id: r.meta.last_row_id, slug, name, provinceId } }, 201);
  },

  async updateDistrict(request, env, id) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const existing = await TaxonomyModel.findDistrictById(env, id);
    if (!existing) return fail(404, 'District not found.');
    const body = await readJson(request);
    const name = str(body?.name, 60);
    const provinceId = int(body?.provinceId ?? existing.province_id, 0);
    if (name.length < 2) return fail(422, 'District name is required.');
    if (!(await TaxonomyModel.findProvinceById(env, provinceId))) return fail(422, 'Choose a province.');
    await TaxonomyModel.updateDistrict(env, id, name, provinceId);
    return json({ district: { id, slug: existing.slug, name, provinceId } });
  },

  async deleteDistrict(request, env, id) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const existing = await TaxonomyModel.findDistrictById(env, id);
    if (!existing) return fail(404, 'District not found.');
    const used = await TaxonomyModel.countDestinationsInDistrict(env, id);
    if (used > 0) return fail(409, `Move or delete the ${used} destination(s) in this district first.`);
    await TaxonomyModel.deleteDistrict(env, id);
    return json({ ok: true });
  }
};

export default AdminContentController;
