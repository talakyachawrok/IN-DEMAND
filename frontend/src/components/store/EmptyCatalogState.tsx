import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export function EmptyCatalogState({
  title = 'New season curation arriving soon',
  description = 'Live catalog products load directly from Supabase. Import products via CJdropshipping or add them manually in the admin dashboard.',
  dbConnected = true,
}: {
  title?: string;
  description?: string;
  dbConnected?: boolean;
}) {
  return (
    <div className="rounded-3xl border border-brand-border bg-brand-surface px-8 py-14 text-center">
      <p className="eyebrow mb-3">Catalog Status</p>
      <h3 className="font-serif italic text-3xl text-brand-ink sm:text-4xl">{title}</h3>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-brand-muted">
        {dbConnected
          ? description
          : 'Connect your backend API & Supabase credentials to display live inventory, pricing, and verified reviews.'}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/admin/cj-importer" className="btn-primary">
          Open Product Importer <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <Link href="/admin/integrations" className="btn-outline">
          Integration Status
        </Link>
      </div>
    </div>
  );
}
