'use client';

import React, { useState, useMemo } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { Category, Product } from '@/types';
import { ProductCard } from './ProductCard';
import { EmptyCatalogState } from './EmptyCatalogState';

export function ProductListingClient({
  title,
  subtitle,
  initialProducts,
  categories,
  dbConnected,
  dbError,
  activeCategorySlug,
}: {
  title: string;
  subtitle?: string;
  initialProducts: Product[];
  categories: Category[];
  dbConnected: boolean;
  dbError?: string;
  activeCategorySlug?: string;
}) {
  const [search, setSearch] = useState('');
  const [categorySlug, setCategorySlug] = useState(activeCategorySlug || 'all');
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc' | 'popular'>('newest');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [inStockOnly, setInStockOnly] = useState(false);

  const filtered = useMemo(() => {
    let list = [...initialProducts];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.short_description || '').toLowerCase().includes(q) ||
          (p.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }
    if (categorySlug !== 'all' && !activeCategorySlug) {
      list = list.filter((p) => p.category?.slug === categorySlug);
    }
    if (maxPrice && Number(maxPrice) > 0) {
      list = list.filter((p) => Number(p.selling_price) <= Number(maxPrice));
    }
    if (inStockOnly) {
      list = list.filter((p) =>
        p.variants && p.variants.length > 0
          ? p.variants.some((v) => v.is_active && v.stock_quantity > 0)
          : true
      );
    }
    switch (sort) {
      case 'price_asc':
        list.sort((a, b) => Number(a.selling_price) - Number(b.selling_price));
        break;
      case 'price_desc':
        list.sort((a, b) => Number(b.selling_price) - Number(a.selling_price));
        break;
      case 'popular':
        list.sort((a, b) => b.sales_count - a.sales_count);
        break;
      default:
        list.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
    return list;
  }, [initialProducts, search, categorySlug, activeCategorySlug, maxPrice, inStockOnly, sort]);

  return (
    <div className="container-app py-14 lg:py-20">
      <div className="mb-12 border-b border-brand-border pb-8">
        <p className="eyebrow mb-2">IN DEMAND Collection</p>
        <h1 className="font-display text-3xl font-semibold sm:text-5xl text-brand-ink">{title}</h1>
        {subtitle && (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-brand-muted sm:text-base">
            {subtitle}
          </p>
        )}
      </div>

      {/* Minimalist Filter Bar */}
      <div className="mb-8 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-subtle" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="input-field rounded-full pl-11 py-2.5"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 lg:ml-auto">
          {!activeCategorySlug && (
            <select
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              className="input-field rounded-full w-auto py-2.5 text-xs font-medium uppercase tracking-wider"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
          )}

          <input
            type="number"
            min="0"
            placeholder="Max USD"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="input-field rounded-full w-28 py-2.5 text-xs"
          />

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="input-field rounded-full w-auto py-2.5 text-xs font-medium uppercase tracking-wider"
          >
            <option value="newest">Sort: Newest</option>
            <option value="popular">Sort: Popular</option>
            <option value="price_asc">Price: Low → High</option>
            <option value="price_desc">Price: High → Low</option>
          </select>

          <label className="inline-flex items-center gap-2 rounded-full border border-brand-border bg-white px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-brand-ink cursor-pointer hover:border-brand-ink transition">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="rounded border-brand-border text-brand-ink"
            />
            In Stock
          </label>
        </div>
      </div>

      <div className="mb-8 flex items-center justify-between text-xs uppercase tracking-[0.14em] text-brand-muted">
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 stroke-[1.5]" />
          {filtered.length} {filtered.length === 1 ? 'object' : 'objects'}
        </span>
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <EmptyCatalogState dbConnected={dbConnected} dbError={dbError} />
      )}
    </div>
  );
}
