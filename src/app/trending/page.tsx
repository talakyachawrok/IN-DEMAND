import React from 'react';
import { StoreShell } from '@/frontend/components/layout/StoreShell';
import { ProductListingClient } from '@/frontend/components/store/ProductListingClient';
import { getCategories, getPublishedProducts } from '@/backend/services/catalog';

export const dynamic = 'force-dynamic';

export default async function TrendingPage() {
  const [categories, res] = await Promise.all([
    getCategories(),
    getPublishedProducts({ trending: true, limit: 48 }),
  ]);
  return (
    <StoreShell>
      <ProductListingClient
        title="Trending Now"
        subtitle="The most sought-after products gaining momentum internationally."
        initialProducts={res.products}
        categories={categories}
        dbConnected={res.dbConnected}
      />
    </StoreShell>
  );
}
