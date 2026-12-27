'use client';

import { apiFetch } from '@/lib/api';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { StoreShell } from '@/components/layout/StoreShell';
import { useStore } from '@/components/providers/StoreProvider';
import { Product } from '@/types';
import { ProductCard } from '@/components/store/ProductCard';

export default function WishlistPage() {
  const { wishlistIds } = useStore();
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    if (wishlistIds.length === 0) {
      setProducts([]);
      return;
    }
    apiFetch('/api/products?limit=60')
      .then((r) => r.json())
      .then((d) => {
        const list = (d.products || []) as Product[];
        setProducts(list.filter((p) => wishlistIds.includes(p.id)));
      })
      .catch(() => undefined);
  }, [wishlistIds]);

  return (
    <StoreShell>
      <div className="container-app py-12">
        <h1 className="font-display text-3xl font-extrabold mb-8">Your Wishlist</h1>
        {products.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-gray-200 bg-brand-surface p-14 text-center">
            <Heart className="mx-auto h-10 w-10 text-gray-300 mb-3" />
            <p className="font-display text-lg font-bold">No saved products yet</p>
            <p className="text-sm text-gray-500 mt-1">Tap the heart icon on any product to save it here.</p>
            <Link href="/shop" className="btn-primary mt-6">Explore Products</Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    </StoreShell>
  );
}
