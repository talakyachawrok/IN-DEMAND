import React from 'react';
import { StoreShell } from '@/components/layout/StoreShell';
import { ProductListingClient } from '@/components/store/ProductListingClient';
import { getCategories, getPublishedProducts } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export default async function CategoryPage({ params }: { params: { slug: string } }) {
  const [categories, res] = await Promise.all([
    getCategories(),
    getPublishedProducts({ categorySlug: params.slug, limit: 48 }),
  ]);
  const category = categories.find((c) => c.slug === params.slug);
  return (
    <StoreShell>
      <ProductListingClient
        title={category?.name || params.slug.replace(/-/g, ' ')}
        subtitle={category?.description || 'Browse curated products in this category.'}
        initialProducts={res.products}
        categories={categories}
        dbConnected={res.dbConnected}
        activeCategorySlug={params.slug}
      />
    </StoreShell>
  );
}
