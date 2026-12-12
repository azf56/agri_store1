import { Request } from 'express';

/**
 * Converts relative asset or image URLs into fully qualified absolute URLs.
 * Essential for Android and mobile clients that cannot resolve relative paths.
 */
export function toAbsoluteImageUrl(req: Request, imageUrl?: string | null): string | null {
  if (!imageUrl) return null;
  
  // Already absolute or data URI
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://') || imageUrl.startsWith('data:')) {
    return imageUrl;
  }

  // Determine base host dynamically or from environment
  const protoHeader = req.headers['x-forwarded-proto'];
  const protocol =
    (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader)?.split(',')[0].trim() ||
    req.protocol ||
    'https';
  const baseUrl = process.env.BASE_URL || `${protocol}://${req.get('host') || 'shop.avinia.ir'}`;
  const cleanPath = imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`;
  return `${baseUrl.replace(/\/$/, '')}${cleanPath}`;
}
