// Turn database rows into the JSON shapes the frontend expects.
import { safeJson } from '../lib/http.js';

export function publicUser(u) {
  if (!u) return null;
  return { id: u.id, name: u.name, email: u.email, role: u.role, avatarUrl: u.avatar_url || null, bio: u.bio || '', createdAt: u.created_at, status: u.status };
}

export function mapCard(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline || '',
    shortDescription: row.short_description,
    imageUrl: row.image_url,
    featured: !!row.featured,
    hiddenGem: !!row.hidden_gem,
    popularity: row.popularity,
    latitude: row.latitude,
    longitude: row.longitude,
    bestTime: row.best_time || '',
    experiences: safeJson(row.experiences, []),
    isPublished: !!row.is_published,
    category: { id: row.category_id, name: row.category_name, slug: row.category_slug, icon: row.category_icon },
    district: { id: row.district_id, name: row.district_name, slug: row.district_slug },
    province: { id: row.province_id, name: row.province_name, slug: row.province_slug },
    avgRating: Math.round(Number(row.avg_rating || 0) * 10) / 10,
    reviewCount: Number(row.review_count || 0),
    budget: { low: row.budget_low, mid: row.budget_mid, high: row.budget_high },
    ...(row._season ? { season: row._season } : {}),
    ...(row._route ? { route: row._route } : {})
  };
}

export const reviewOut = (r) => ({
  id: r.id, rating: r.rating, title: r.title, body: r.body, images: safeJson(r.images, []), status: r.status,
  createdAt: r.created_at, updatedAt: r.updated_at, userId: r.user_id,
  user: { name: r.user_name || 'Traveller', avatarUrl: r.user_avatar || null }
});

export function destinationDetail(row) {
  return {
    ...mapCard(row),
    description: row.description, history: row.history || '', culture: row.culture || '',
    attractions: safeJson(row.attractions, []), thingsToDo: safeJson(row.things_to_do, []),
    travelTips: safeJson(row.travel_tips, []), safetyInfo: row.safety_info || '',
    entryFee: row.entry_fee || null, openingHours: row.opening_hours || null, infoVerified: !!row.info_verified,
    gallery: [...new Set([row.image_url, ...safeJson(row.gallery, [])])]
  };
}

export function adminDestination(row) {
  return {
    id: row.id, slug: row.slug, name: row.name, categoryId: row.category_id, districtId: row.district_id,
    tagline: row.tagline || '', shortDescription: row.short_description, description: row.description,
    history: row.history || '', culture: row.culture || '', attractions: safeJson(row.attractions, []),
    thingsToDo: safeJson(row.things_to_do, []), bestTime: row.best_time || '', travelTips: safeJson(row.travel_tips, []),
    safetyInfo: row.safety_info || '', entryFee: row.entry_fee || '', openingHours: row.opening_hours || '',
    infoVerified: !!row.info_verified, budgetLow: row.budget_low, budgetMid: row.budget_mid, budgetHigh: row.budget_high,
    latitude: row.latitude, longitude: row.longitude, imageUrl: row.image_url, gallery: safeJson(row.gallery, []),
    featured: !!row.featured, hiddenGem: !!row.hidden_gem, popularity: row.popularity,
    experiences: safeJson(row.experiences, []), isPublished: !!row.is_published,
    createdAt: row.created_at, updatedAt: row.updated_at
  };
}

export function adminArticle(a) {
  return { id: a.id, slug: a.slug, title: a.title, excerpt: a.excerpt, content: a.content, imageUrl: a.image_url, authorName: a.author_name, category: a.category, readTime: a.read_time, published: !!a.published, createdAt: a.created_at, updatedAt: a.updated_at };
}

export function articleCard(a) {
  return { id: a.id, slug: a.slug, title: a.title, excerpt: a.excerpt, imageUrl: a.image_url, authorName: a.author_name, category: a.category, readTime: a.read_time, createdAt: a.created_at };
}
