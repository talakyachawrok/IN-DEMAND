'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, Eye, ShoppingBag, Star } from 'lucide-react';
import { Product } from '@/types';
import { useStore } from '@/components/providers/StoreProvider';
import { QuickViewModal } from './QuickViewModal';

export function ProductCard({ product }: { product: Product }) {
  const { formatPrice, addToCart, toggleWishlist, isWishlisted } = useStore();
  const [quickOpen, setQuickOpen] = useState(false);

  const primaryImage =
    product.images?.find((i) => i.is_primary)?.url ||
    product.images?.[0]?.url ||
    null;
  const wished = isWishlisted(product.id);
  const firstVariant = product.variants?.find((v) => v.is_active) || null;
  const price = Number(firstVariant?.selling_price ?? product.selling_price);
  const compareAt = Number(firstVariant?.compare_at_price ?? product.compare_at_price ?? 0);
  const hasDiscount = compareAt > price;
  const discountPct = hasDiscount ? Math.round(((compareAt - price) / compareAt) * 100) : 0;
  const hasVariants = (product.variants || []).length > 0;
  const outOfStock = hasVariants && (product.variants || []).every((v) => v.stock_quantity <= 0);

  return (
    <>
      <article className="group flex flex-col">
        {/* Editorial 4:5 Portrait Image Frame */}
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-brand-surface border border-brand-border/50">
          <Link href={`/product/${product.slug}`} className="block h-full w-full">
            {primaryImage ? (
              <Image
                src={primaryImage}
                alt={product.title}
                fill
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[11px] uppercase tracking-[0.15em] text-brand-subtle">
                No Image
              </div>
            )}
          </Link>

          {/* Subtle Editorial Badges */}
          <div className="absolute left-3.5 top-3.5 flex flex-col items-start gap-1.5">
            {hasDiscount && (
              <span className="rounded-full bg-brand-ink px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.1em] text-white">
                -{discountPct}%
              </span>
            )}
            {!hasDiscount && product.is_trending && (
              <span className="rounded-full bg-white/95 backdrop-blur-sm px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.1em] text-brand-ink">
                Trending
              </span>
            )}
            {outOfStock && (
              <span className="rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.1em] text-rose-700">
                Sold Out
              </span>
            )}
          </div>

          {/* Wishlist & Quick View Controls */}
          <div className="absolute right-3.5 top-3.5 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-brand-ink backdrop-blur-sm transition hover:bg-white"
            >
              <Heart className={`h-3.5 w-3.5 stroke-[1.6] ${wished ? 'fill-brand-ink text-brand-ink' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              aria-label="Quick view"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-brand-ink backdrop-blur-sm opacity-0 group-hover:opacity-100 transition hover:bg-white"
            >
              <Eye className="h-3.5 w-3.5 stroke-[1.6]" />
            </button>
          </div>

          {/* Hover Quick Add Bar */}
          {!outOfStock && (
            <button
              type="button"
              onClick={() =>
                addToCart({
                  productId: product.id,
                  variantId: firstVariant?.id || null,
                  title: product.title,
                  variantTitle: firstVariant?.title || null,
                  slug: product.slug,
                  imageUrl: primaryImage,
                  unitPrice: price,
                  compareAtPrice: hasDiscount ? compareAt : null,
                  quantity: 1,
                  maxStock: firstVariant?.stock_quantity ?? 20,
                  cjVid: firstVariant?.cj_vid || null,
                })
              }
              className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-center gap-2 rounded-full bg-brand-ink/95 py-2.5 text-[11px] font-medium uppercase tracking-[0.12em] text-white opacity-0 translate-y-2 backdrop-blur-sm transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 hover:bg-black"
            >
              <ShoppingBag className="h-3.5 w-3.5 stroke-[1.6]" /> Add to Bag
            </button>
          )}
        </div>

        {/* Clean Metadata Below Card */}
        <div className="flex flex-1 flex-col pt-4 px-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-brand-muted truncate">
              {product.category?.name || 'Collection'}
            </span>
            <span className={`text-[10px] font-medium uppercase tracking-[0.1em] shrink-0 ${outOfStock ? 'text-rose-700' : 'text-emerald-800'}`}>
              {outOfStock ? 'Unavailable' : 'In Stock'}
            </span>
          </div>

          <Link
            href={`/product/${product.slug}`}
            className="mt-1.5 text-sm font-medium text-brand-ink line-clamp-2 hover:underline underline-offset-4 transition-colors"
          >
            {product.title}
          </Link>

          {/* Show verified ratings ONLY when genuine reviews exist */}
          {product.review_count > 0 && (
            <div className="mt-1.5 flex items-center gap-1 text-xs text-brand-muted">
              <Star className="h-3 w-3 fill-brand-ink text-brand-ink" />
              <span className="font-medium text-brand-ink">{Number(product.rating_avg).toFixed(1)}</span>
              <span>({product.review_count})</span>
            </div>
          )}

          <div className="mt-auto flex items-baseline gap-2.5 pt-2.5">
            <span className="text-sm font-semibold text-brand-ink">{formatPrice(price)}</span>
            {hasDiscount && (
              <span className="text-xs text-brand-subtle line-through">{formatPrice(compareAt)}</span>
            )}
          </div>
        </div>
      </article>

      {quickOpen && <QuickViewModal product={product} onClose={() => setQuickOpen(false)} />}
    </>
  );
}
