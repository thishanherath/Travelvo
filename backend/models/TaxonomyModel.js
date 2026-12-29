// Categories, provinces and districts data access (MongoDB).
import { getDb, nextId, runResult } from '../db/index.js';

const strip = (doc) => { if (!doc) return doc; const { _id, ...rest } = doc; return rest; };

const TaxonomyModel = {
  async metaCategories(env) {
    const db = getDb();
    const cats = await db.collection('categories').find({}, { projection: { _id: 0 } }).sort({ sort_order: 1, name: 1 }).toArray();
    return Promise.all(cats.map(async (c) => ({
      ...c,
      destination_count: await db.collection('destinations').countDocuments({ category_id: c.id, is_published: 1 })
    })));
  },

  async allProvinces(env) {
    return getDb().collection('provinces').find({}, { projection: { _id: 0 } }).sort({ name: 1 }).toArray();
  },

  async allDistricts(env) {
    return getDb().collection('districts').find({}, { projection: { _id: 0 } }).sort({ name: 1 }).toArray();
  },

  async experienceRows(env) {
    return getDb().collection('destinations').find({ is_published: 1 }, { projection: { _id: 0, experiences: 1 } }).toArray();
  },

  async metaStats(env) {
    const db = getDb();
    const [destinations, provinces, reviews] = await Promise.all([
      db.collection('destinations').countDocuments({ is_published: 1 }),
      db.collection('provinces').countDocuments({}),
      db.collection('reviews').countDocuments({ status: 'approved' })
    ]);
    return { destinations, provinces, reviews };
  },

  // Categories (admin)
  async findCategoryById(env, id) {
    return strip(await getDb().collection('categories').findOne({ id }));
  },
  async categorySlugExists(env, slug) {
    return strip(await getDb().collection('categories').findOne({ slug }, { projection: { _id: 0, id: 1 } }));
  },
  async createCategory(env, { slug, name, tagline, description, icon, image, sortOrder, ts }) {
    const id = await nextId('categories');
    await getDb().collection('categories').insertOne({ id, slug, name, tagline, description, icon, image_url: image, sort_order: sortOrder, created_at: ts, updated_at: ts });
    return runResult(id, 1);
  },
  async updateCategory(env, id, { name, tagline, description, icon, image, sortOrder, ts }) {
    const r = await getDb().collection('categories').updateOne({ id }, { $set: { name, tagline, description, icon, image_url: image, sort_order: sortOrder, updated_at: ts } });
    return runResult(0, r.modifiedCount);
  },
  async deleteCategory(env, id) {
    const r = await getDb().collection('categories').deleteOne({ id });
    return runResult(0, r.deletedCount);
  },
  async countDestinationsInCategory(env, id) {
    return getDb().collection('destinations').countDocuments({ category_id: id });
  },

  // Provinces
  async findProvinceById(env, id) {
    return strip(await getDb().collection('provinces').findOne({ id }));
  },
  async provinceSlugExists(env, slug) {
    return strip(await getDb().collection('provinces').findOne({ slug }, { projection: { _id: 0, id: 1 } }));
  },
  async createProvince(env, slug, name) {
    const id = await nextId('provinces');
    await getDb().collection('provinces').insertOne({ id, slug, name });
    return runResult(id, 1);
  },
  async updateProvince(env, id, name) {
    const r = await getDb().collection('provinces').updateOne({ id }, { $set: { name } });
    return runResult(0, r.modifiedCount);
  },
  async deleteProvince(env, id) {
    const r = await getDb().collection('provinces').deleteOne({ id });
    return runResult(0, r.deletedCount);
  },
  async countDistrictsInProvince(env, id) {
    return getDb().collection('districts').countDocuments({ province_id: id });
  },

  // Districts
  async findDistrictById(env, id) {
    return strip(await getDb().collection('districts').findOne({ id }));
  },
  async districtSlugExists(env, slug) {
    return strip(await getDb().collection('districts').findOne({ slug }, { projection: { _id: 0, id: 1 } }));
  },
  async createDistrict(env, slug, name, provinceId) {
    const id = await nextId('districts');
    await getDb().collection('districts').insertOne({ id, slug, name, province_id: provinceId });
    return runResult(id, 1);
  },
  async updateDistrict(env, id, name, provinceId) {
    const r = await getDb().collection('districts').updateOne({ id }, { $set: { name, province_id: provinceId } });
    return runResult(0, r.modifiedCount);
  },
  async deleteDistrict(env, id) {
    const r = await getDb().collection('districts').deleteOne({ id });
    return runResult(0, r.deletedCount);
  },
  async countDestinationsInDistrict(env, id) {
    return getDb().collection('destinations').countDocuments({ district_id: id });
  }
};

export default TaxonomyModel;
