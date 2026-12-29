// Dashboard analytics queries (MongoDB).
import { getDb } from '../db/index.js';

function lastMonths(n = 6) {
  const out = [];
  const d = new Date();
  d.setUTCDate(1);
  for (let i = n - 1; i >= 0; i--) {
    const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1));
    out.push(m.toISOString().slice(0, 7));
  }
  return out;
}

const AdminModel = {
  async stats(env) {
    const db = getDb();
    const months = lastMonths(6);
    const since = months[0] + '-01';

    const [users, admins, destinations, reviews, trips, wishlists, pendingReviews, avgAgg, cats, dests, reviewDocs, userDocs, ratingAgg] = await Promise.all([
      db.collection('users').countDocuments({}),
      db.collection('users').countDocuments({ role: 'admin' }),
      db.collection('destinations').countDocuments({}),
      db.collection('reviews').countDocuments({}),
      db.collection('trips').countDocuments({}),
      db.collection('wishlists').countDocuments({}),
      db.collection('reviews').countDocuments({ status: 'pending' }),
      db.collection('reviews').aggregate([{ $match: { status: 'approved' } }, { $group: { _id: null, avg: { $avg: '$rating' } } }]).toArray(),
      db.collection('categories').find({}).sort({ sort_order: 1, name: 1 }).toArray(),
      db.collection('destinations').find({}, { projection: { _id: 0 } }).toArray(),
      db.collection('reviews').find({}, { projection: { _id: 0, destination_id: 1, status: 1, rating: 1, created_at: 1 } }).toArray(),
      db.collection('users').find({}, { projection: { _id: 0, created_at: 1 } }).toArray(),
      db.collection('reviews').aggregate([{ $group: { _id: '$rating', count: { $sum: 1 } } }, { $sort: { _id: -1 } }]).toArray()
    ]);

    const countByCategory = new Map();
    for (const d of dests) countByCategory.set(d.category_id, (countByCategory.get(d.category_id) || 0) + 1);
    const destinationsByCategory = cats.map((c) => ({ name: c.name, count: countByCategory.get(c.id) || 0 }));

    const reviewMonthMap = {};
    const userMonthMap = {};
    for (const r of reviewDocs) {
      if (r.created_at && r.created_at >= since) {
        const m = r.created_at.slice(0, 7);
        reviewMonthMap[m] = (reviewMonthMap[m] || 0) + 1;
      }
    }
    for (const u of userDocs) {
      if (u.created_at && u.created_at >= since) {
        const m = u.created_at.slice(0, 7);
        userMonthMap[m] = (userMonthMap[m] || 0) + 1;
      }
    }

    const reviewStats = new Map();
    for (const r of reviewDocs) {
      if (r.status !== 'approved') continue;
      const s = reviewStats.get(r.destination_id) || { count: 0, total: 0 };
      s.count += 1;
      s.total += r.rating;
      reviewStats.set(r.destination_id, s);
    }
    const catMap = new Map(cats.map((c) => [c.id, c]));
    const topDestinations = dests
      .map((d) => {
        const s = reviewStats.get(d.id) || { count: 0, total: 0 };
        return { d, review_count: s.count, avg_rating: s.count ? s.total / s.count : 0 };
      })
      .sort((a, b) => b.review_count - a.review_count || b.avg_rating - a.avg_rating || (b.d.popularity || 0) - (a.d.popularity || 0))
      .slice(0, 5)
      .map(({ d, review_count, avg_rating }) => ({
        id: d.id, slug: d.slug, name: d.name, image_url: d.image_url,
        category: catMap.get(d.category_id)?.name || '', review_count, avg_rating
      }));

    const [latestReviews, allUsers] = await Promise.all([
      db.collection('reviews').find({}, { projection: { _id: 0 } }).sort({ created_at: -1 }).limit(6).toArray(),
      db.collection('users').find({}, { projection: { _id: 0 } }).sort({ created_at: -1 }).limit(5).toArray()
    ]);
    const userIds = [...new Set(latestReviews.map((r) => r.user_id))];
    const destIds = [...new Set(latestReviews.map((r) => r.destination_id))];
    const [reviewUsers, reviewDests] = await Promise.all([
      db.collection('users').find({ id: { $in: userIds } }).toArray(),
      db.collection('destinations').find({ id: { $in: destIds } }).toArray()
    ]);
    const uMap = new Map(reviewUsers.map((u) => [u.id, u]));
    const dMap = new Map(reviewDests.map((d) => [d.id, d]));
    const recentReviews = latestReviews.map((r) => ({
      id: r.id, rating: r.rating, title: r.title, body: r.body, status: r.status, created_at: r.created_at,
      user_name: uMap.get(r.user_id)?.name || '', destination_name: dMap.get(r.destination_id)?.name || '',
      destination_slug: dMap.get(r.destination_id)?.slug || ''
    }));
    const recentUsers = allUsers.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, created_at: u.created_at }));
    const ratingDistribution = ratingAgg.map((r) => ({ rating: r._id, count: r.count }));

    return {
      totals: { users, admins, destinations, reviews, trips, wishlists, pendingReviews, avgRating: Math.round(Number(avgAgg[0]?.avg || 0) * 10) / 10 },
      reviewsByMonth: months.map((m) => ({ month: m, count: reviewMonthMap[m] || 0 })),
      usersByMonth: months.map((m) => ({ month: m, count: userMonthMap[m] || 0 })),
      destinationsByCategory,
      topDestinations,
      recentReviews,
      recentUsers,
      ratingDistribution
    };
  }
};

export default AdminModel;
