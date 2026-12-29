// Image upload and delivery controllers.
import { str, nowIso } from '../lib/http.js';
import { limitOrFail } from '../middleware/rateLimit.js';
import { requireUser } from '../middleware/auth.js';
import UploadModel from '../models/UploadModel.js';
import { json, fail } from '../views/response.js';

const MAX_BYTES = 5 * 1024 * 1024;

function sniffImage(bytes) {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return { mime: 'image/png', ext: 'png' };
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return { mime: 'image/webp', ext: 'webp' };
  return null;
}

const UploadController = {
  // GET /api/images/:id  (public, immutable cache)
  async serve(request, env, id) {
    const row = await UploadModel.findById(env, id);
    if (!row || !env.FILES) return fail(404, 'Image not found.');
    const obj = await env.FILES.get(row.r2_key);
    if (!obj) return fail(404, 'Image not found.');
    return new Response(obj.body, {
      headers: {
        'content-type': row.mime_type,
        'cache-control': 'public, max-age=31536000, immutable',
        'x-content-type-options': 'nosniff'
      }
    });
  },

  async create(request, env) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    if (!env.FILES) return fail(503, 'Image storage is not configured.');
    const limited = await limitOrFail(env, `upload:${user.id}`, 60, 3600);
    if (limited) return limited;
    const len = Number(request.headers.get('content-length') || 0);
    if (len > MAX_BYTES + 200000) return fail(413, 'Image is too large. Maximum size is 5 MB.');
    let form;
    try {
      form = await request.formData();
    } catch {
      return fail(400, 'Send the image as multipart/form-data with a "file" field.');
    }
    const file = form.get('file');
    if (!file || typeof file === 'string' || typeof file.arrayBuffer !== 'function') return fail(400, 'Choose an image file to upload.');
    if (file.size > MAX_BYTES) return fail(413, 'Image is too large. Maximum size is 5 MB.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = sniffImage(bytes);
    if (!kind) return fail(415, 'Only JPEG, PNG and WebP images are accepted.');
    const id = crypto.randomUUID();
    const key = `uploads/${id}.${kind.ext}`;
    await env.FILES.put(key, bytes, { httpMetadata: { contentType: kind.mime, cacheControl: 'public, max-age=31536000, immutable' } });
    const imageUrl = `/api/images/${id}`;
    await UploadModel.create(env, { id, userId: user.id, filename: str(file.name || 'image', 120), mimeType: kind.mime, size: bytes.length, r2Key: key, url: imageUrl, ts: nowIso() });
    return json({ image: { id, url: imageUrl, mimeType: kind.mime, size: bytes.length } }, 201);
  },

  async remove(request, env, id) {
    const { user, response } = await requireUser(request, env);
    if (response) return response;
    const row = await UploadModel.findById(env, id);
    if (!row) return fail(404, 'Image not found.');
    if (row.user_id !== user.id && user.role !== 'admin') return fail(403, 'You can only delete your own uploads.');
    if (env.FILES) await env.FILES.delete(row.r2_key);
    await UploadModel.remove(env, row.id);
    return json({ ok: true });
  }
};

export default UploadController;
