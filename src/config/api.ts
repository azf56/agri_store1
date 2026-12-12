/**
 * Global API and Domain Configuration for AgriStore
 * Unified Frontend + Backend API on: https://shop.avinia.ir
 */

export const getBackendUrl = (): string => {
  // 1. Explicit Vite env variable (only needed if backend is hosted on a separate domain)
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL.replace(/\/$/, '');
  }

  // 2. Same-origin for unified deployment (shop.avinia.ir, localhost, preview)
  return '';
};

export const BACKEND_URL = getBackendUrl();

export const FRONTEND_URL = (
  import.meta.env.VITE_SITE_URL || 'https://shop.avinia.ir'
).replace(/\/$/, '');

/**
 * Builds the API URL (defaults to same-origin relative path like /api/v1/products
 * unless VITE_API_BASE_URL is explicitly configured).
 */
export const apiUrl = (path: string): string => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const backend = getBackendUrl();
  if (backend) {
    return `${backend}${cleanPath}`;
  }
  return cleanPath;
};

/**
 * Enhanced fetch wrapper that routes relative API requests
 * to the configured backend host (or same-origin /api by default).
 */
export const apiFetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  if (typeof input === 'string') {
    return fetch(apiUrl(input), init);
  }
  return fetch(input, init);
};

/**
 * Resolves uploaded media URLs (images, MSDS PDFs) so they point to the backend server.
 */
export const resolveMediaUrl = (pathOrUrl: string | undefined | null): string => {
  if (!pathOrUrl) return '';
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://') || pathOrUrl.startsWith('data:')) {
    return pathOrUrl;
  }
  const cleanPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  const backend = getBackendUrl();
  if (backend) {
    return `${backend}${cleanPath}`;
  }
  return cleanPath;
};
