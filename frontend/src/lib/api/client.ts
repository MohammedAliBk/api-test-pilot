import createClient, { type Middleware } from 'openapi-fetch';
import { getSession } from '@/lib/session';
import type { paths } from './schema.gen';

const authMiddleware: Middleware = {
  onRequest({ request }) {
    const token = getSession()?.token;
    if (token) request.headers.set('Authorization', `Bearer ${token}`);
    return request;
  },
};

export const apiClient = createClient<paths>({
  baseUrl:
    (import.meta.env.VITE_API_URL as string | undefined) || window.location.origin,
  // Resolve fetch on every call. A captured reference would skip MSW, which
  // replaces globalThis.fetch after this module is loaded.
  fetch: (request) => globalThis.fetch(request),
});

apiClient.use(authMiddleware);
