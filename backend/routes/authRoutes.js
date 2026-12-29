import AuthController from '../controllers/authController.js';
import { fail } from '../views/response.js';

export async function authRoutes(request, env, url) {
  const m = request.method;
  const p = url.pathname;
  if (!p.startsWith('/api/auth/')) return null;

  if (p === '/api/auth/register' && m === 'POST') return AuthController.register(request, env);
  if (p === '/api/auth/login'    && m === 'POST') return AuthController.login(request, env);
  if (p === '/api/auth/refresh'  && m === 'POST') return AuthController.refresh(request, env);
  if (p === '/api/auth/logout'   && m === 'POST') return AuthController.logout(request, env);
  if (p === '/api/auth/me'       && m === 'GET')  return AuthController.me(request, env);
  if (p === '/api/auth/profile'  && m === 'PATCH') return AuthController.updateProfile(request, env);
  if (p === '/api/auth/reviews'  && m === 'GET')  return AuthController.myReviews(request, env);

  return fail(404, 'Not found.');
}
