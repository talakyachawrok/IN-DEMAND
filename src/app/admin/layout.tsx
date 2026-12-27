import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { AdminShell } from '@/frontend/components/admin/AdminShell';
import { getCurrentAdmin, getCurrentUser } from '@/backend/security/auth';
import { isSupabaseConfigured } from '@/backend/config/env';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-surface p-6">
        <div className="max-w-lg rounded-3xl border border-gray-200 bg-white p-8 space-y-4 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-extrabold">Admin Setup Required</h1>
          <p className="text-sm leading-relaxed text-gray-600">
            The admin dashboard is protected by Supabase Authentication and Role-Based Access Control (<code>admin_users</code>).
            Configure your Supabase environment variables in <code>.env.local</code>, run the SQL migration, register an account,
            and promote your user to <code>super_admin</code> to unlock <code>/admin</code>.
          </p>
          <div className="rounded-xl bg-brand-ink p-4 text-xs text-gray-200 font-mono overflow-x-auto">
            NEXT_PUBLIC_SUPABASE_URL=...<br />
            NEXT_PUBLIC_SUPABASE_ANON_KEY=...<br />
            SUPABASE_SERVICE_ROLE_KEY=...
          </div>
          <Link href="/" className="btn-primary">Return to Storefront</Link>
        </div>
      </div>
    );
  }

  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin');

  const admin = await getCurrentAdmin();
  if (!admin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-surface p-6">
        <div className="max-w-md rounded-3xl border border-rose-200 bg-white p-8 text-center space-y-4">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="font-display text-2xl font-extrabold">Access Denied</h1>
          <p className="text-sm text-gray-600">
            Signed in as <strong>{user.email}</strong>, which does not have administrator permissions in <code>admin_users</code>.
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
