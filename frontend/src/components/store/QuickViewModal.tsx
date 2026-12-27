'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { X, ShoppingBag, Heart, ArrowRight } from 'lucide-react';
import { Product } from '@/types';
import { useStore } from '@/components/providers/StoreProvider';

export function QuickViewModal({
  product,
  onClose,
}: {
  product: Product | null;
  onClose: () => void;
}) {
  const { formatPrice, addToCart, toggleWishlist, isWishlisted } = useStore();
  const variants = (product?.variants || []).filter((v) => v.is_active);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    variants[0]?.id || null
  );

  if (!product) return null;

  const activeVariant = variants.find((v) => v.id === selectedVariantId) || variants[0] || null;
  const price = Number(activeVariant?.selling_price ?? product.selling_price);
  const compareAt = Number(activeVariant?.compare_at_price ?? product.compare_at_price ?? 0);
  const hasDiscount = compareAt > price;
  const stock = activeVariant?.stock_quantity ?? 20;
  const outOfStock = variants.length > 0 && stock <= 0;
  const image =
    activeVariant?.image_url ||
    product.images?.find((i) => i.is_primary)?.url ||
    product.images?.[0]?.url ||
    null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div
        className="absolute inset-0 bg-brand-ink/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl grid md:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-brand-ink shadow-sm hover:bg-white transition"
        >
          <X className="h-4 w-4 stroke-[1.5]" />
        </button>

        {/* Image */}
        <div className="relative aspect-[4/5] bg-brand-surface">
          {image ? (
            <Image src={image} alt={product.title} fill className="object-cover" sizes="420px" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-brand-subtle">
              No Image
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-col p-7 sm:p-9">
          {product.category && <span className="eyebrow">{product.category.name}</span>}
          <h3 className="mt-2 font-display text-2xl font-semibold text-brand-ink">
            {product.title}
          </h3>

          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="text-lg font-semibold text-brand-ink">{formatPrice(price)}</span>
            {hasDiscount && (
              <>
                <span className="text-sm text-brand-subtle line-through">{formatPrice(compareAt)}</span>
                <span className="rounded-full bg-brand-stone px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-ink">
                  -{Math.round(((compareAt - price) / compareAt) * 100)}%
                </span>
              </>
            )}
          </div>

          <p className="mt-3 text-xs font-medium uppercase tracking-[0.12em]">
            <span className={outOfStock ? 'text-rose-700' : 'text-emerald-800'}>
              {outOfStock ? 'Out of Stock' : 'In Stock · Ready to Ship'}
            </span>
          </p>

          {product.short_description && (
            <p className="mt-4 text-sm leading-relaxed text-brand-muted line-clamp-3">
              {product.short_description}
            </p>
          )}

          {variants.length > 0 && (
            <div className="mt-5 space-y-2">
              <span className="eyebrow">Option</span>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                      (activeVariant?.id === v.id)
                        ? 'border-brand-ink bg-brand-ink text-white'
                        : 'border-brand-border text-brand-ink hover:border-brand-ink'
                    }`}
                  >
                    {v.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-auto pt-7 space-y-3">
            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  addToCart({
                    productId: product.id,
                    variantId: activeVariant?.id || null,
                    title: product.title,
                    variantTitle: activeVariant?.title || null,
                    slug: product.slug,
                    imageUrl: image,
                    unitPrice: price,
                    compareAtPrice: hasDiscount ? compareAt : null,
                    quantity: 1,
                    maxStock: stock,
                    cjVid: activeVariant?.cj_vid || null,
                  });
                  onClose();
                }}
                className="btn-primary flex-1"
              >
                <ShoppingBag className="h-3.5 w-3.5" /> Add to Bag
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-brand-border hover:border-brand-ink transition"
                aria-label="Toggle wishlist"
              >
                <Heart
                  className={`h-4 w-4 stroke-[1.5] ${
                    isWishlisted(product.id) ? 'fill-brand-ink text-brand-ink' : ''
                  }`}
                />
              </button>
            </div>
            <Link
              href={`/product/${product.slug}`}
              onClick={onClose}
              className="flex items-center justify-center gap-1.5 py-2 text-xs font-medium uppercase tracking-[0.12em] text-brand-muted hover:text-brand-ink transition"
            >
              View Full Details <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
