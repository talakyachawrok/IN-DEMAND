import React from 'react';
import Link from 'next/link';
import { PackageSearch, ArrowRight, Settings } from 'lucide-react';

export function EmptyCatalogState({
  title = 'No published products yet',
  description = 'Your IN DEMAND catalog is connected and ready. Import real products from CJdropshipping or add products manually inside the admin dashboard.',
  dbConnected = true,
}: {
  title?: string;
  description?: string;
  dbConnected?: boolean;
}) {
  return (
    <div className="rounded-3xl border border-dashed border-gray-200 bg-brand-surface p-10 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
        <PackageSearch className="h-7 w-7 text-brand-blue" />
      </div>
      <h3 className="font-display text-xl font-bold text-brand-ink">{title}</h3>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-gray-600">
        {dbConnected
          ? description
          : 'Supabase environment variables are not configured yet. Connect NEXT_PUBLIC_SUPABASE_URL and keys to load live catalog products, accounts, and orders.'}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link href="/admin/cj-importer" className="btn-primary">
          Open CJ Product Importer <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/admin/integrations" className="btn-outline">
          <Settings className="h-4 w-4" /> Integration Status
        </Link>
      </div>
    </div>
  );
}
