// Travel articles data access (MongoDB).
import { getDb, nextId, runResult } from '../db/index.js';

const strip = (doc) => { if (!doc) return doc; const { _id, ...rest } = doc; return rest; };

const ArticleModel = {
  async listPublished(env) {
    return getDb().collection('travel_articles').find({ published: 1 }, { projection: { _id: 0 } }).sort({ created_at: -1 }).toArray();
  },

  async findPublishedBySlug(env, slug) {
    return getDb().collection('travel_articles').findOne({ slug, published: 1 }, { projection: { _id: 0 } });
  },

  async othersPublished(env, excludeId) {
    return getDb().collection('travel_articles').find({ published: 1, id: { $ne: excludeId } }, { projection: { _id: 0 } }).sort({ created_at: -1 }).limit(3).toArray();
  },

  async listAll(env) {
    return getDb().collection('travel_articles').find({}, { projection: { _id: 0 } }).sort({ created_at: -1 }).toArray();
  },

  async findById(env, id) {
    return strip(await getDb().collection('travel_articles').findOne({ id }));
  },

  async uniqueSlug(env, base, excludeId = 0) {
    const col = getDb().collection('travel_articles');
    let slug = base || 'story';
    let n = 1;
    for (;;) {
      const row = await col.findOne({ slug }, { projection: { id: 1 } });
      if (!row || row.id === excludeId) return slug;
      n += 1;
      slug = `${base}-${n}`;
    }
  },

  async slugExists(env, slug) {
    return strip(await getDb().collection('travel_articles').findOne({ slug }, { projection: { _id: 0, id: 1 } }));
  },

  async create(env, data, ts) {
    const id = await nextId('travel_articles');
    await getDb().collection('travel_articles').insertOne({
      id, slug: data.slug, title: data.title, excerpt: data.excerpt, content: data.content, image_url: data.imageUrl,
      author_name: data.authorName, category: data.category, read_time: data.readTime, published: data.published,
      created_at: ts, updated_at: ts
    });
    return runResult(id, 1);
  },

  async update(env, id, data, ts) {
    const r = await getDb().collection('travel_articles').updateOne(
      { id },
      { $set: { slug: data.slug, title: data.title, excerpt: data.excerpt, content: data.content, image_url: data.imageUrl, author_name: data.authorName, category: data.category, read_time: data.readTime, published: data.published, updated_at: ts } }
    );
    return runResult(0, r.modifiedCount);
  },

  async remove(env, id) {
    const r = await getDb().collection('travel_articles').deleteOne({ id });
    return runResult(0, r.deletedCount);
  }
};

export default ArticleModel;
