import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldAlert, Database } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { checkCurrentAdmin, getCurrentUser, isSupabaseConfigured } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-surface p-6">
        <div className="max-w-lg rounded-3xl border border-brand-border bg-white p-8 space-y-4 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold">Admin Setup Required</h1>
          <p className="text-sm leading-relaxed text-brand-muted">
            Supabase environment variables are missing in this deployment (<code>NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
            <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>). Add them in Vercel Project Settings → Environment Variables,
            redeploy, run the SQL migrations, and promote your registered user to <code>super_admin</code>.
          </p>
          <div className="rounded-xl bg-brand-ink p-4 text-xs text-gray-200 font-mono overflow-x-auto">
            NEXT_PUBLIC_SUPABASE_URL=https://wsaeuecwlbcmckazdhig.supabase.co<br />
            NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
          </div>
          <Link href="/" className="btn-primary">Return to Storefront</Link>
        </div>
      </div>
    );
  }

  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin');

  const { admin, tableMissing, dbError } = await checkCurrentAdmin();

  if (tableMissing || dbError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-surface p-6">
        <div className="max-w-lg rounded-3xl border border-amber-200 bg-white p-8 space-y-4 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <Database className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold">Database Migration Required</h1>
          <p className="text-sm leading-relaxed text-brand-muted">
            Signed in as <strong>{user.email}</strong>, but Supabase could not verify <code>public.admin_users</code>.
          </p>
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs font-mono text-amber-900">
            {dbError}
          </div>
          <p className="text-xs text-brand-muted leading-relaxed">
            Run <code>backend/supabase/migrations/001_initial_schema.sql</code>,{' '}
            <code>002_compatibility_views.sql</code>, and <code>seed.sql</code> in Supabase Dashboard → SQL Editor,
            then insert your user into <code>public.admin_users</code> as <code>super_admin</code>.
          </p>
          <Link href="/" className="btn-outline">Return to Storefront</Link>
        </div>
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-surface p-6">
        <div className="max-w-md rounded-3xl border border-rose-200 bg-white p-8 text-center space-y-4">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="font-display text-2xl font-bold">Access Denied</h1>
          <p className="text-sm text-brand-muted">
            Signed in as <strong>{user.email}</strong>, which does not have an active administrator row in <code>public.admin_users</code>.
          </p>
          <Link href="/" className="btn-outline">Return to Storefront</Link>
        </div>
      </div>
    );
  }

  return (
    <AdminShell adminEmail={admin.email} adminRole={admin.role}>
      {children}
    </AdminShell>
  );
}
