import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export function EmptyCatalogState({
  title = 'New season curation arriving soon',
  description = 'Supabase is connected and ready. Add products manually or import products from CJdropshipping inside the admin dashboard.',
  dbConnected = true,
  dbError,
}: {
  title?: string;
  description?: string;
  dbConnected?: boolean;
  dbError?: string;
}) {
  return (
    <div className="rounded-3xl border border-brand-border bg-brand-surface px-8 py-14 text-center">
      <p className="eyebrow mb-3">{dbConnected ? 'Catalog Ready' : 'Database Setup Required'}</p>
      <h3 className="font-serif italic text-3xl text-brand-ink sm:text-4xl">{title}</h3>
      <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-brand-muted">
        {dbConnected
          ? description
          : dbError ||
            'Connect your Supabase credentials and run database migrations to display live inventory, pricing, and verified reviews.'}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/admin/products/add" className="btn-primary">
          Add Product <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <Link href="/admin/integrations" className="btn-outline">
          Integration Status
        </Link>
      </div>
    </div>
  );
}
