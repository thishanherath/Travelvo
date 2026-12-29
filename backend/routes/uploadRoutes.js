import UploadController from '../controllers/uploadController.js';

export async function uploadRoutes(request, env, url) {
  const m = request.method;
  const seg = url.pathname.split('/').filter(Boolean);

  // GET or DELETE /api/images/:id
  if (seg[1] === 'images' && seg.length === 3) {
    if (m === 'GET') return UploadController.serve(request, env, seg[2]);
    if (m === 'DELETE') return UploadController.remove(request, env, seg[2]);
  }
  // POST /api/uploads
  if (url.pathname === '/api/uploads' && m === 'POST') return UploadController.create(request, env);
  return null;
}
