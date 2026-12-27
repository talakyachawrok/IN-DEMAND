'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, RefreshCw } from 'lucide-react';

interface TableCheck {
  exists: boolean;
  count: number;
  error: string | null;
}

interface LiveStatusResponse {
  timestamp: string;
  supabase: {
    configured: boolean;
    projectHost: string | null;
    keyVarUsed: string | null;
    missingEnv: string[];
    reachable: boolean;
    authOk: boolean;
    storageOk: boolean;
    tables: {
      products: TableCheck;
      categories: TableCheck;
      admin_users: TableCheck;
    };
  };
  backend: {
    configured: boolean;
    url: string | null;
    reachable: boolean;
    error: string | null;
    integrations: Record<string, { configured?: boolean; label?: string; missingEnv?: string[]; mode?: string; note?: string }> | null;
  };
}

export default function AdminIntegrationsPage() {
  const [status, setStatus] = useState<LiveStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = () => {
    setLoading(true);
    setErr('');
    fetch('/api/integration-status', { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => setStatus(d))
      .catch((e) => setErr(e instanceof Error ? e.message : 'Status check failed'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  if (loading) {
    return <p className="py-12 text-center text-sm text-brand-muted">Running live connectivity checks...</p>;
  }

  if (err || !status) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
        Failed to check integration status: {err || 'No response'}
      </div>
    );
  }

  const sb = status.supabase;
  const allTablesExist =
    sb.tables.products.exists && sb.tables.categories.exists && sb.tables.admin_users.exists;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Live Integrations Status</h1>
          <p className="text-xs text-brand-muted mt-0.5">
            Real server-side connectivity checks run at {new Date(status.timestamp).toLocaleTimeString()}. No secret values are exposed.
          </p>
        </div>
        <button type="button" onClick={load} className="btn-outline text-xs py-2 px-4">
          <RefreshCw className="h-3.5 w-3.5" /> Re-check
        </button>
      </div>

      {/* Supabase Card */}
      <div className="rounded-3xl border border-brand-border bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold">Supabase PostgreSQL, Auth & Storage</h2>
            <p className="text-xs text-brand-muted mt-0.5">
              Project: <code>{sb.projectHost || 'Not configured'}</code> · Key var: <code>{sb.keyVarUsed || 'Missing'}</code>
            </p>
          </div>
          {sb.configured && sb.reachable && allTablesExist ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> Connected & Ready
            </span>
          ) : sb.configured && sb.reachable ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5" /> Migrations Pending
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
              <XCircle className="h-3.5 w-3.5" /> Not Connected
            </span>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-3 text-xs">
          <div className="rounded-xl bg-brand-surface p-3">
            <span className="text-brand-muted block">Auth Endpoint</span>
            <strong className={sb.authOk ? 'text-emerald-700' : 'text-rose-700'}>
              {sb.authOk ? 'Reachable (OK)' : 'Unreachable'}
            </strong>
          </div>
          <div className="rounded-xl bg-brand-surface p-3">
            <span className="text-brand-muted block">Storage Endpoint</span>
            <strong className={sb.storageOk ? 'text-emerald-700' : 'text-rose-700'}>
              {sb.storageOk ? 'Reachable (OK)' : 'Unreachable'}
            </strong>
          </div>
          <div className="rounded-xl bg-brand-surface p-3">
            <span className="text-brand-muted block">Schema Migrations</span>
            <strong className={allTablesExist ? 'text-emerald-700' : 'text-amber-700'}>
              {allTablesExist ? 'Tables Found' : 'Missing Tables'}
            </strong>
          </div>
        </div>

        <div className="divide-y divide-brand-border/70 border-y border-brand-border/70 text-xs">
          {(['products', 'categories', 'admin_users'] as const).map((t) => {
            const info = sb.tables[t];
            return (
              <div key={t} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <code className="font-semibold">public.{t}</code>
                {info.exists ? (
                  <span className="text-emerald-700 font-semibold">Exists ({info.count} rows visible)</span>
                ) : (
                  <span className="text-rose-700 font-medium">{info.error || 'Missing'}</span>
                )}
              </div>
            );
          })}
        </div>

        {sb.missingEnv.length > 0 && (
          <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-800">
            <strong>Missing Vercel env vars:</strong> <code>{sb.missingEnv.join(', ')}</code>
          </div>
        )}

        {sb.reachable && !allTablesExist && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 space-y-1">
            <p className="font-bold">Action required in Supabase Dashboard → SQL Editor:</p>
            <p>1. Run <code>backend/supabase/migrations/001_initial_schema.sql</code></p>
            <p>2. Run <code>backend/supabase/seed.sql</code></p>
            <p>3. Register at <code>/register</code>, then promote your email in <code>public.admin_users</code>.</p>
          </div>
        )}
      </div>

      {/* Optional Express Backend API Card */}
      <div className="rounded-3xl border border-brand-border bg-white p-6 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold">Standalone Backend API (CJdropshipping & Payment Webhooks)</h2>
            <p className="text-xs text-brand-muted mt-0.5">
              URL: <code>{status.backend.url || 'Not set'}</code>
            </p>
          </div>
          {status.backend.reachable ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> Reachable
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5" /> Offline / Not Deployed
            </span>
          )}
        </div>
        <p className="text-xs text-brand-muted leading-relaxed">
          Storefront browsing, auth, wishlist, cart, and direct product management work directly via Supabase.
          Deploy <code>backend/</code> (Render/Railway) and set <code>NEXT_PUBLIC_API_URL</code> on Vercel to enable server-only CJdropshipping API 2.0, Razorpay/PayPal signed webhooks, and Resend emails.
        </p>
        {status.backend.error && (
          <div className="rounded-xl bg-brand-surface p-3 text-xs text-brand-muted">
            Check result: <code>{status.backend.error}</code>
          </div>
        )}
      </div>
    </div>
  );
}
