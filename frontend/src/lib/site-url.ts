export const PRODUCTION_SITE_URL = 'https://indemand-beige.vercel.app';

/**
 * Ensures post-auth redirect paths stay strictly relative to our origin
 * (prevents open-redirect attacks such as //evil.com or https://evil.com).
 */
export function sanitizeNextPath(next: string | null | undefined, fallback = '/account'): string {
  if (!next || typeof next !== 'string') return fallback;
  const trimmed = next.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  return trimmed;
}

/**
 * Resolves the canonical site URL across local dev, Vercel previews, and production.
 * Never returns localhost in production builds.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, '');

  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/$/, '');
  }

  const prodHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (prodHost) return `https://${prodHost.replace(/^https?:\/\//, '').replace(/\/$/, '')}`;

  const vercelHost = process.env.VERCEL_URL?.trim();
  if (vercelHost) return `https://${vercelHost.replace(/^https?:\/\//, '').replace(/\/$/, '')}`;

  return process.env.NODE_ENV === 'production'
    ? PRODUCTION_SITE_URL
    : 'http://localhost:3000';
}

/**
 * Builds the Supabase Auth callback URL for email verification & password resets.
 * Uses the active browser origin (never hardcodes localhost in production).
 */
export function getAuthCallbackUrl(nextPath = '/account'): string {
  const safeNext = sanitizeNextPath(nextPath, '/account');
  return `${getSiteUrl()}/auth/callback?next=${encodeURIComponent(safeNext)}`;
}
