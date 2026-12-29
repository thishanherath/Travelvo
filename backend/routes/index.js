// Route table: map API requests to controllers.
import { authRoutes } from './authRoutes.js';
import { publicRoutes } from './publicRoutes.js';
import { reviewRoutes } from './reviewRoutes.js';
import { tripRoutes } from './tripRoutes.js';
import { uploadRoutes } from './uploadRoutes.js';
import { adminContentRoutes } from './adminContentRoutes.js';
import { adminRoutes } from './adminRoutes.js';
import { fail } from '../views/response.js';

const routes = [authRoutes, publicRoutes, reviewRoutes, tripRoutes, uploadRoutes, adminContentRoutes, adminRoutes];

export async function routeApi(request, env, url, ctx) {
  for (const route of routes) {
    const res = await route(request, env, url, ctx);
    if (res) return res;
  }
  return fail(404, 'API route not found.');
}
