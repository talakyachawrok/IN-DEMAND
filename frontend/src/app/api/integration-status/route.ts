import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

async function checkTable(
  supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>,
  table: string
) {
  const { error, count } = await supabase
    .from(table)
    .select('id', { count: 'exact', head: true });
  if (!error) return { exists: true, count: count ?? 0, error: null };
  return {
    exists: error.code !== 'PGRST205',
    count: 0,
    error: `${error.code || 'ERROR'}: ${error.message}`,
  };
}

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const hasKey = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const keyVarUsed = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ? 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'
    : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? 'NEXT_PUBLIC_SUPABASE_ANON_KEY'
    : null;

  const missingFrontendEnv: string[] = [];
  if (!supabaseUrl) missingFrontendEnv.push('NEXT_PUBLIC_SUPABASE_URL');
  if (!hasKey) missingFrontendEnv.push('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');

  const supabaseReport: Record<string, unknown> = {
    configured: missingFrontendEnv.length === 0,
    urlSet: Boolean(supabaseUrl),
    projectHost: supabaseUrl ? new URL(supabaseUrl).host : null,
    keyVarUsed,
    missingEnv: missingFrontendEnv,
    reachable: false,
    authOk: false,
    storageOk: false,
    tables: {
      products: { exists: false, count: 0, error: 'Not checked' },
      categories: { exists: false, count: 0, error: 'Not checked' },
      admin_users: { exists: false, count: 0, error: 'Not checked' },
    },
  };

  if (missingFrontendEnv.length === 0) {
    const supabase = await createServerSupabaseClient();
    const pubKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      '';

    try {
      const authRes = await fetch(`${supabaseUrl}/auth/v1/settings`, {
        headers: { apikey: pubKey },
        signal: AbortSignal.timeout(5000),
      });
      supabaseReport.authOk = authRes.ok;
      supabaseReport.reachable = true;
    } catch {
      supabaseReport.reachable = false;
    }

    try {
      const storRes = await fetch(`${supabaseUrl}/storage/v1/bucket`, {
        headers: { apikey: pubKey },
        signal: AbortSignal.timeout(5000),
      });
      supabaseReport.storageOk = storRes.ok;
    } catch {
      supabaseReport.storageOk = false;
    }

    if (supabase) {
      const [products, categories, adminUsers] = await Promise.all([
        checkTable(supabase, 'products'),
        checkTable(supabase, 'categories'),
        checkTable(supabase, 'admin_users'),
      ]);
      supabaseReport.tables = {
        products,
        categories,
        admin_users: adminUsers,
      };
    }
  }

  // Probe optional standalone Express backend API
  const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
  const backendReport: {
    configured: boolean;
    url: string | null;
    reachable: boolean;
    integrations: Record<string, unknown> | null;
    error: string | null;
  } = {
    configured: Boolean(apiUrl && !apiUrl.includes('localhost')),
    url: apiUrl || null,
    reachable: false,
    integrations: null,
    error: null,
  };

  if (apiUrl) {
    try {
      const res = await fetch(`${apiUrl}/api/health`, {
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const data = await res.json();
        backendReport.reachable = true;
        backendReport.integrations = data.integrations || null;
      } else {
        backendReport.error = `HTTP ${res.status}`;
      }
    } catch (err) {
      backendReport.error =
        err instanceof Error ? err.message : 'Backend API unreachable';
    }
  } else {
    backendReport.error = 'NEXT_PUBLIC_API_URL not set (required only for CJdropshipping & webhook endpoints).';
  }

  return NextResponse.json({
    ok: true,
    timestamp: new Date().toISOString(),
    supabase: supabaseReport,
    backend: backendReport,
  });
}
