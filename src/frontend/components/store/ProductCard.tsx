'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { Product } from '@/types';
import { useStore } from '@/frontend/components/providers/StoreProvider';

export function ProductCard({ product }: { product: Product }) {
  const { formatPrice, addToCart, toggleWishlist, isWishlisted } = useStore();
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

  return (
    <div className="card-premium group flex flex-col overflow-hidden">
      <div className="relative aspect-square overflow-hidden bg-brand-surface">
        <Link href={`/product/${product.slug}`} className="block h-full w-full">
          {primaryImage ? (
            <Image
              src={primaryImage}
              alt={product.title}
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs font-medium text-gray-400">
              No Product Image
            </div>
          )}
        </Link>

        {/* Badges */}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {product.is_trending && (
            <span className="rounded-full bg-brand-orange px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Trending
            </span>
          )}
          {hasDiscount && (
            <span className="rounded-full bg-brand-ink px-2.5 py-0.5 text-[10px] font-bold text-white">
              -{discountPct}%
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label="Toggle wishlist"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-gray-700 shadow-sm backdrop-blur-sm transition hover:scale-105 hover:text-brand-orange"
        >
          <Heart className={`h-4 w-4 ${wished ? 'fill-brand-orange text-brand-orange' : ''}`} />
        </button>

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
          className="absolute bottom-3 left-3 right-3 flex items-center justify-center gap-2 rounded-xl bg-brand-ink/95 py-2.5 text-xs font-semibold text-white opacity-0 translate-y-2 backdrop-blur-sm transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0 hover:bg-brand-blue"
        >
          <ShoppingBag className="h-3.5 w-3.5" /> Add to Cart
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        {product.category && (
          <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-blue">
            {product.category.name}
          </span>
        )}
        <Link
          href={`/product/${product.slug}`}
          className="mt-1 font-display text-sm font-bold text-brand-ink line-clamp-2 hover:text-brand-blue transition-colors"
        >
          {product.title}
        </Link>

        {/* Only show genuine verified ratings when review_count > 0 */}
        {product.review_count > 0 && (
          <div className="mt-1.5 flex items-center gap-1 text-xs text-gray-600">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="font-semibold">{Number(product.rating_avg).toFixed(1)}</span>
            <span className="text-gray-400">({product.review_count})</span>
          </div>
        )}

        <div className="mt-auto flex items-baseline gap-2 pt-3">
          <span className="font-display text-base font-extrabold text-brand-ink">
            {formatPrice(price)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-gray-400 line-through">{formatPrice(compareAt)}</span>
          )}
        </div>
      </div>
    </div>
  );
}
