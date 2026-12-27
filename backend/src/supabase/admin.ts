import { createClient } from '@supabase/supabase-js';

/**
 * SERVER-ONLY Supabase Admin client using SUPABASE_SERVICE_ROLE_KEY.
 * Bypasses RLS for webhooks, CJ token storage, audit logs, and verified server operations.
 * NEVER import this file in client components.
 */
export function createAdminSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
