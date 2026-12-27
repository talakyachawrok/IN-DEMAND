import React from 'react';
import { StoreShell } from '@/frontend/components/layout/StoreShell';
import { ProductListingClient } from '@/frontend/components/store/ProductListingClient';
import { getCategories, getPublishedProducts } from '@/backend/services/catalog';

export const dynamic = 'force-dynamic';

export default async function NewArrivalsPage() {
  const [categories, res] = await Promise.all([
    getCategories(),
    getPublishedProducts({ newArrival: true, sort: 'newest', limit: 48 }),
  ]);
  return (
    <StoreShell>
      <ProductListingClient
        title="New Arrivals"
        subtitle="Freshly sourced products added to IN DEMAND."
        initialProducts={res.products}
        categories={categories}
        dbConnected={res.dbConnected}
      />
    </StoreShell>
  );
}
