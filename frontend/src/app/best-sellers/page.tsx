import React from 'react';
import { StoreShell } from '@/components/layout/StoreShell';
import { ProductListingClient } from '@/components/store/ProductListingClient';
import { getCategories, getPublishedProducts } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export default async function BestSellersPage() {
  const [categories, res] = await Promise.all([
    getCategories(),
    getPublishedProducts({ bestSeller: true, sort: 'popular', limit: 48 }),
  ]);
  return (
    <StoreShell>
      <ProductListingClient
        title="Best Sellers"
        subtitle="Top-performing essentials loved by customers worldwide."
        initialProducts={res.products}
        categories={categories}
        dbConnected={res.dbConnected}
      />
    </StoreShell>
  );
}
