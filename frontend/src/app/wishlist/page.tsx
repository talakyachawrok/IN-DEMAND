'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { StoreShell } from '@/components/layout/StoreShell';
import { useStore } from '@/components/providers/StoreProvider';
import { createClient } from '@/lib/supabase/client';
import { Product } from '@/types';
import { ProductCard } from '@/components/store/ProductCard';

export default function WishlistPage() {
  const { wishlistIds } = useStore();
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    if (wishlistIds.length === 0) { setProducts([]); return; }
    try {
      const supabase = createClient();
      supabase
        .from('products')
        .select('*, category:categories(*), images:product_images(*), variants:product_variants(*)')
        .eq('status', 'published')
        .in('id', wishlistIds)
        .then(({ data }) => setProducts((data as Product[]) || []));
    } catch {
      setProducts([]);
    }
  }, [wishlistIds]);

  return (
    <StoreShell>
      <div className="container-app py-16">
        <div className="mb-10 border-b border-brand-border pb-6">
          <p className="eyebrow mb-1">Saved Selection</p>
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">Your Wishlist</h1>
        </div>
        {products.length === 0 ? (
          <div className="rounded-3xl border border-brand-border bg-brand-surface p-16 text-center">
            <Heart className="mx-auto h-8 w-8 stroke-[1.4] text-brand-subtle mb-3" />
            <p className="font-serif italic text-2xl text-brand-ink">No saved objects yet</p>
            <Link href="/shop" className="btn-primary mt-6 inline-flex">Explore Collection</Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    </StoreShell>
  );
}
