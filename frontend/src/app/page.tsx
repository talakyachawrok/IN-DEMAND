import React from 'react';
import { StoreShell } from '@/components/layout/StoreShell';
import { HomepageClient } from '@/components/store/HomepageClient';
import { getCategories, getPublishedProducts } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [categories, trendingRes, bestRes, newRes] = await Promise.all([
    getCategories(),
    getPublishedProducts({ trending: true, limit: 8 }),
    getPublishedProducts({ bestSeller: true, limit: 8 }),
    getPublishedProducts({ newArrival: true, limit: 8 }),
  ]);

  return (
    <StoreShell>
      <HomepageClient
        categories={categories}
        trending={trendingRes.products}
        bestSellers={bestRes.products}
        newArrivals={newRes.products}
        dbConnected={trendingRes.dbConnected}
        dbError={trendingRes.dbError}
      />
    </StoreShell>
  );
}
