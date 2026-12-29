// API smoke test. Run with the backend on :8787 (npm start) and MongoDB Atlas in backend/.env.
// Usage: cd backend && npm run test:api
import fs from 'node:fs';

const BASE = process.env.API_BASE || 'http://127.0.0.1:8787';
const envText = fs.readFileSync(new URL('../.env', import.meta.url), 'utf8');
const ADMIN_EMAIL = /ADMIN_EMAIL=(.*)/.exec(envText)?.[1]?.trim();
const ADMIN_PASSWORD = /ADMIN_PASSWORD=(.*)/.exec(envText)?.[1]?.trim();
let pass = 0, fail = 0;
const check = (name, cond, extra = '') => { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name, extra); } };

class Client {
  constructor() { this.cookie = ''; }
  async req(method, path, body, extraHeaders = {}) {
    const headers = { ...extraHeaders };
    if (this.cookie) headers.Cookie = this.cookie;
    let payload;
    if (body instanceof FormData) payload = body;
    else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    const res = await fetch(BASE + '/api' + path, { method, headers, body: payload });
    const sc = res.headers.get('set-cookie');
    if (sc) this.cookie = sc.split(';')[0];
    let data = null; try { data = await res.json(); } catch {}
    return { status: res.status, data };
  }
}

const user = new Client();
const email = `smoke_${Date.now()}@example.com`;
let r = await user.req('POST', '/auth/register', { name: 'Smoke Tester', email, password: 'Traveler123' });
check('register user', r.status === 201 && r.data.user?.email === email, JSON.stringify(r.data));
check('register rejects weak password', (await new Client().req('POST', '/auth/register', { name: 'X Y', email: `w${Date.now()}@ex.com`, password: 'short' })).status === 422);
r = await user.req('GET', '/auth/me'); check('me returns user', r.data.user?.name === 'Smoke Tester');
r = await user.req('GET', '/admin/stats'); check('non-admin blocked from admin API', r.status === 403, r.status);

r = await user.req('GET', '/destinations?q=ella&sort=alpha'); check('search finds Ella', r.data.items?.some((d) => d.slug === 'ella') && r.data.total >= 1);
const sigiriyaRes = (await user.req('GET', '/destinations/sigiriya')).data;
const sigiriya = sigiriyaRes.destination;
const ella = (await user.req('GET', '/destinations/ella')).data.destination;
check('destination detail has related/nearby/gallery', Array.isArray(sigiriyaRes.nearby) && Array.isArray(sigiriyaRes.related) && Array.isArray(sigiriya.gallery) && Array.isArray(sigiriyaRes.reviews));
check('destination has accurate coordinates', Math.abs(sigiriya.latitude - 7.957) < 0.01 && sigiriya.infoVerified === false);
r = await user.req('GET', '/destinations?category=waterfalls&province=central'); check('category+province filter returns 0 central waterfalls correctly', r.data.items.every((d) => d.category.slug === 'waterfalls' && d.province.slug === 'central'));
r = await user.req('GET', '/destinations?experience=Beach&hidden=1'); check('experience + hidden filter', r.data.items.length >= 1 && r.data.items.every((d) => d.hiddenGem && d.experiences.includes('Beach')));

r = await user.req('POST', `/wishlist/${sigiriya.id}`); check('wishlist add', r.status === 201 && r.data.saved === true);
r = await user.req('GET', '/wishlist'); check('wishlist persists', r.data.items.some((d) => d.id === sigiriya.id));

r = await user.req('POST', '/trips', { name: 'Smoke Hill Trip', startDate: '2027-02-01', endDate: '2027-02-03', notes: 'Test notes' });
const trip = r.data.trip; check('trip create has 3 days', r.status === 201 && trip.days.length === 3, JSON.stringify(r.data));
r = await user.req('POST', `/trips/${trip.id}/days/1/items`, { destinationId: ella.id, notes: 'Morning train' }); check('add stop day 1', r.status === 201 && r.data.trip.days[0].items.length === 1);
r = await user.req('POST', `/trips/${trip.id}/days/1/items`, { destinationId: ella.id }); check('duplicate stop on same day blocked', r.status === 409);
r = await user.req('POST', `/trips/${trip.id}/days/1/items`, { destinationId: sigiriya.id }); const trip2 = r.data.trip; check('second stop added', trip2.days[0].items.length === 2);
const [i1, i2] = trip2.days[0].items;
r = await user.req('POST', `/trips/${trip.id}/reorder`, { dayNumber: 1, itemIds: [i2.id, i1.id] }); check('reorder stops', r.data.trip.days[0].items[0].id === i2.id);
r = await user.req('PATCH', `/trips/${trip.id}/items/${i1.id}`, { dayNumber: 2, notes: 'Moved note' }); check('move stop to day 2 + note', r.data.trip.days[1].items[0].destination.slug === 'ella' && r.data.trip.days[1].items[0].notes === 'Moved note');
r = await user.req('PUT', `/trips/${trip.id}`, { name: 'Smoke Hill Trip', startDate: '2027-02-01', endDate: '2027-02-01', notes: '' }); check('shortening trip with later plans blocked', r.status === 409);
r = await user.req('PUT', `/trips/${trip.id}`, { name: 'Smoke Hill Trip Extended', startDate: '2027-02-01', endDate: '2027-02-05', notes: 'Longer' }); check('extend trip adds days', r.data.trip.days.length === 5 && r.data.trip.name.includes('Extended'));
const other = new Client(); await other.req('POST', '/auth/register', { name: 'Other User', email: `other_${Date.now()}@example.com`, password: 'Traveler123' });
check('another user cannot read trip', (await other.req('GET', `/trips/${trip.id}`)).status === 404);
check('another user cannot read wishlist item mutation? wishlist empty', (await other.req('GET', '/wishlist')).data.items.length === 0);

// Reviews
r = await user.req('POST', `/destinations/${sigiriya.id}/reviews`, { rating: 5, title: 'Wonderful sunrise climb', body: 'We climbed early and the view from the top was unforgettable. Take water.' });
check('create review', r.status === 201, JSON.stringify(r.data)); const reviewId = r.data.review?.id;
check('duplicate review blocked', (await user.req('POST', `/destinations/${sigiriya.id}/reviews`, { rating: 4, title: 'Again', body: 'Trying to post a second review for the same place.' })).status === 409);
r = await user.req('GET', '/destinations/sigiriya'); check('review appears in detail + rating', r.data.destination.reviewCount === 1 && r.data.reviews.some((x) => x.id === reviewId));
r = await user.req('PATCH', `/reviews/${reviewId}`, { rating: 4, title: 'Great sunrise climb', body: 'Updated: still a superb early morning climb, go before 7 am.' }); check('edit own review', r.status === 200 && r.data.review.rating === 4);
check('other user cannot edit review', (await other.req('PATCH', `/reviews/${reviewId}`, { rating: 1, title: 'Nope', body: 'Trying to edit a review that I do not own.' })).status === 403);

// Upload a tiny PNG
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
const fd = new FormData(); fd.append('file', new Blob([png], { type: 'image/png' }), 'pixel.png');
r = await user.req('POST', '/uploads', fd); check('upload valid PNG', r.status === 201 && r.data.image.url.startsWith('/api/images/'), JSON.stringify(r.data));
const imgUrl = r.data.image?.url;
const imgRes = await fetch(BASE + imgUrl); check('uploaded image served with correct type', imgRes.status === 200 && imgRes.headers.get('content-type') === 'image/png');
const bad = new FormData(); bad.append('file', new Blob([Buffer.from('<script>alert(1)</script>')], { type: 'image/png' }), 'evil.png');
check('upload rejects non-image bytes', (await user.req('POST', '/uploads', bad)).status === 415);

// Admin
const admin = new Client();
r = await admin.req('POST', '/auth/login', { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
check('admin login', r.status === 200 && r.data.user?.role === 'admin', `${r.status} ${JSON.stringify(r.data)}`);
r = await admin.req('GET', '/admin/stats'); check('admin stats real counts', r.status === 200 && r.data.totals.users >= 3 && r.data.totals.destinations === 25, JSON.stringify(r.data.totals));
r = await admin.req('GET', '/admin/reviews?status=all'); check('admin sees reviews', r.data.items.some((x) => x.id === reviewId));
r = await admin.req('PATCH', `/admin/reviews/${reviewId}`, { status: 'rejected' }); check('admin rejects review', r.status === 200);
check('rejected review hidden from public', (await user.req('GET', '/destinations/sigiriya')).data.reviews.every((x) => x.id !== reviewId));
r = await user.req('PATCH', `/reviews/${reviewId}`, { rating: 5, title: 'Great sunrise climb', body: 'Updated after moderation: a superb early morning climb, go before 7 am.' }); check('edited rejected review goes to pending', r.data.review?.status === 'pending', JSON.stringify(r.data));
r = await admin.req('GET', '/admin/users'); check('admin lists users', r.data.items?.length >= 3);
const adminMe = (await admin.req('GET', '/auth/me')).data.user;
check('admin cannot demote self', (await admin.req('PATCH', `/admin/users/${adminMe.id}`, { role: 'user' })).status === 400);

// Admin destination CRUD
const meta = (await admin.req('GET', '/meta')).data;
r = await admin.req('POST', '/admin/destinations', { name: 'Smoke Test Cove', categoryId: meta.categories[0].id, districtId: meta.provinces[0].districts[0].id, shortDescription: 'A temporary test destination for the smoke test.', description: 'This destination exists only for the automated smoke test and should be removed afterwards.', imageUrl: '/images/destinations/mirissa.webp', latitude: 6.1, longitude: 80.1, gallery: ['/images/destinations/mirissa.webp'], attractions: ['One'], thingsToDo: ['Two'], travelTips: ['Three'], experiences: ['Beach'], budgetLow: 5000, budgetMid: 12000, budgetHigh: 25000, popularity: 10, isPublished: true });
check('admin create destination', r.status === 201, JSON.stringify(r.data)); const newId = r.data.destination?.id; const newSlug = r.data.destination?.slug;
check('new destination is public', (await new Client().req('GET', `/destinations/${newSlug}`)).status === 200);
r = await admin.req('PUT', `/admin/destinations/${newId}`, { ...r.data.destination, name: 'Smoke Test Cove Updated' }); check('admin update destination', r.status === 200 && r.data.destination.name.endsWith('Updated'), JSON.stringify(r.data).slice(0, 200));
r = await admin.req('POST', '/admin/destinations', { name: 'Bad Dest' , categoryId: 9999, districtId: 9999, shortDescription: 'x', description: 'y', imageUrl: 'not-a-url', latitude: 500, longitude: 500 }); check('admin destination validation rejects bad input', r.status === 422 && Object.keys(r.data.fields || {}).length >= 3);
r = await admin.req('DELETE', `/admin/destinations/${newId}`); check('admin delete destination', r.status === 200);

// Taxonomy CRUD
r = await admin.req('POST', '/admin/categories', { name: 'Smoke Category', tagline: 'Temporary', imageUrl: '/images/destinations/ella.webp' }); check('create category', r.status === 201); const catId = r.data.category?.id;
check('delete unused category', (await admin.req('DELETE', `/admin/categories/${catId}`)).status === 200);
check('cannot delete category in use (expect 409)', (await admin.req('DELETE', `/admin/categories/${meta.categories[0].id}`)).status === 409);
r = await admin.req('POST', '/admin/districts', { name: 'Smoke District', provinceId: meta.provinces[0].id }); check('create district', r.status === 201); const distId = r.data.district?.id;
check('delete unused district', (await admin.req('DELETE', `/admin/districts/${distId}`)).status === 200);

// Articles CRUD
r = await admin.req('POST', '/admin/articles', { title: 'Smoke Test Story', excerpt: 'A temporary story for the smoke test only.', content: 'Paragraph one is long enough to pass validation for the smoke test article content. '.repeat(2), imageUrl: '/images/destinations/kandy.webp', category: 'Guides', readTime: 3, published: false });
check('create draft article', r.status === 201, JSON.stringify(r.data)); const artId = r.data.article?.id;
check('draft article hidden publicly', (await new Client().req('GET', `/articles/${r.data.article.slug}`)).status === 404);
r = await admin.req('PUT', `/admin/articles/${artId}`, { ...r.data.article, published: true }); check('publish article', r.status === 200 && r.data.article.published === true);
check('published article visible publicly', (await new Client().req('GET', `/articles/${r.data.article.slug}`)).status === 200);
check('delete article', (await admin.req('DELETE', `/admin/articles/${artId}`)).status === 200);

// Cleanup + security checks
check('delete own review', (await user.req('DELETE', `/reviews/${reviewId}`)).status === 200);
check('delete trip', (await user.req('DELETE', `/trips/${trip.id}`)).status === 200);
check('wishlist remove', (await user.req('DELETE', `/wishlist/${sigiriya.id}`)).status === 200);
check('cross-origin write rejected', (await user.req('POST', '/trips', { name: 'Evil', startDate: '2027-01-01', endDate: '2027-01-02' }, { Origin: 'https://evil.example' })).status === 403);
check('unauthenticated private route blocked', (await new Client().req('GET', '/trips')).status === 401);
r = await user.req('POST', '/auth/logout'); check('logout', r.status === 200);
check('session revoked after logout', (await user.req('GET', '/auth/me')).data.user === null);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
