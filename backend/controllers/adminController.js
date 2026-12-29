// Admin dashboard, review moderation and user management controllers.
import { readJson, str, nowIso } from '../lib/http.js';
import { requireAdmin } from '../middleware/auth.js';
import AdminModel from '../models/AdminModel.js';
import ReviewModel from '../models/ReviewModel.js';
import UserModel from '../models/UserModel.js';
import { json, fail } from '../views/response.js';
import { publicUser } from '../views/presenters.js';

const AdminController = {
  async stats(request, env) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    return json(await AdminModel.stats(env));
  },

  async listReviews(request, env, url) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const status = url.searchParams.get('status') || 'all';
    const filter = ['all', 'approved', 'pending', 'rejected'].includes(status) ? status : 'all';
    const [rows, counts] = await Promise.all([ReviewModel.adminList(env, filter), ReviewModel.countByStatus(env)]);
    return json({
      items: rows.map((r) => ({
        id: r.id, rating: r.rating, title: r.title, body: r.body, images: JSON.parse(r.images || '[]'), status: r.status,
        createdAt: r.created_at, updatedAt: r.updated_at, userId: r.user_id, destinationId: r.destination_id,
        userName: r.user_name, userEmail: r.user_email, destinationName: r.destination_name,
        destinationSlug: r.destination_slug, destinationImage: r.destination_image
      })),
      counts
    });
  },

  async updateReviewStatus(request, env, id) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const body = await readJson(request);
    const status = str(body?.status, 20);
    if (!['approved', 'pending', 'rejected'].includes(status)) return fail(422, 'Status must be approved, pending or rejected.');
    const result = await ReviewModel.updateStatus(env, id, status, nowIso());
    if (!result.meta.changes) return fail(404, 'Review not found.');
    return json({ ok: true, status });
  },

  async listUsers(request, env, url) {
    const { response } = await requireAdmin(request, env);
    if (response) return response;
    const q = (url.searchParams.get('q') || '').trim().toLowerCase().slice(0, 60);
    const rows = await UserModel.listForAdmin(env, q);
    return json({
      items: rows.map((u) => ({
        id: u.id, name: u.name, email: u.email, role: u.role, status: u.status, avatarUrl: u.avatar_url,
        createdAt: u.created_at, reviewCount: u.review_count, tripCount: u.trip_count, wishlistCount: u.wishlist_count
      }))
    });
  },

  async updateUser(request, env, id) {
    const { user: admin, response } = await requireAdmin(request, env);
    if (response) return response;
    const target = await UserModel.findFullById(env, id);
    if (!target) return fail(404, 'User not found.');
    const body = await readJson(request);
    if (!body) return fail(400, 'Invalid request body.');
    let role = target.role;
    let status = target.status;
    if (body.role !== undefined) {
      if (!['user', 'admin'].includes(body.role)) return fail(422, 'Invalid role.');
      role = body.role;
    }
    if (body.status !== undefined) {
      if (!['active', 'suspended'].includes(body.status)) return fail(422, 'Invalid status.');
      status = body.status;
    }
    if (id === admin.id && (role !== 'admin' || status !== 'active')) return fail(400, 'You cannot remove your own admin access or suspend your own account.');
    if (target.role === 'admin' && role !== 'admin') {
      if ((await UserModel.countActiveAdmins(env)) <= 1) return fail(400, 'At least one active administrator is required.');
    }
    await UserModel.updateRoleStatus(env, id, role, status, nowIso());
    if (status === 'suspended') await UserModel.revokeAllRefreshTokens(env, id);
    return json({ user: { ...publicUser({ ...target, role, status }), role, status } });
  }
};

export default AdminController;
