'use client';

import { createClient } from '@/lib/supabase/client';

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || ''
).replace(/\/$/, '');

const hasSupabaseClient = () =>
  Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers || {});
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (hasSupabaseClient() && !headers.has('Authorization')) {
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.access_token) {
        headers.set('Authorization', `Bearer ${session.access_token}`);
      }
    } catch {
      // unauthenticated
    }
  }

  if (path.startsWith('http')) return fetch(path, { ...init, headers });
  if (!API_BASE_URL) {
    return new Response(
      JSON.stringify({
        error:
          'Standalone backend API (NEXT_PUBLIC_API_URL) is not configured on Vercel. Deploy backend/ and set NEXT_PUBLIC_API_URL for CJdropshipping & webhook endpoints.',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  return fetch(`${API_BASE_URL}${path}`, { ...init, headers });
}
