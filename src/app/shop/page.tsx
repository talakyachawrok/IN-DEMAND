import React from 'react';
import { StoreShell } from '@/frontend/components/layout/StoreShell';
import { ProductListingClient } from '@/frontend/components/store/ProductListingClient';
import { getCategories, getPublishedProducts } from '@/backend/services/catalog';

export const dynamic = 'force-dynamic';

export default async function ShopPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const [categories, res] = await Promise.all([
    getCategories(),
    getPublishedProducts({ search: searchParams.q, limit: 60 }),
  ]);

  return (
    <StoreShell>
      <ProductListingClient
        title={searchParams.q ? `Search: "${searchParams.q}"` : 'Shop All Products'}
        subtitle="Explore our complete catalog of trending, practical, and innovative lifestyle essentials."
        initialProducts={res.products}
        categories={categories}
        dbConnected={res.dbConnected}
      />
    </StoreShell>
  );
}
