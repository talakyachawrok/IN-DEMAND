'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ShoppingBag,
  Heart,
  Truck,
  ShieldCheck,
  Star,
  Check,
  ChevronDown,
  Minus,
  Plus,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Product, Review } from '@/types';
import { useStore } from '@/components/providers/StoreProvider';
import { ProductCard } from './ProductCard';

export function ProductDetailClient({
  product,
  reviews,
  related,
}: {
  product: Product;
  reviews: Review[];
  related: Product[];
}) {
  const { formatPrice, addToCart, toggleWishlist, isWishlisted } = useStore();
  const router = useRouter();

  const images = product.images?.length ? product.images : [];
  const variants = (product.variants || []).filter((v) => v.is_active);
  const [selectedImage, setSelectedImage] = useState(images[0]?.url || null);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(variants[0]?.id || null);
  const [qty, setQty] = useState(1);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revState, setRevState] = useState<{ status: 'idle' | 'submitting' | 'done' | 'error'; msg?: string }>({ status: 'idle' });

  const activeVariant = variants.find((v) => v.id === selectedVariantId) || null;
  const price = Number(activeVariant?.selling_price ?? product.selling_price);
  const compareAt = Number(activeVariant?.compare_at_price ?? product.compare_at_price ?? 0);
  const hasDiscount = compareAt > price;
  const stock = activeVariant?.stock_quantity ?? 20;
  const outOfStock = variants.length > 0 && stock <= 0;
  const displayImage = activeVariant?.image_url || selectedImage;

  const handleAdd = (redirectCheckout = false) => {
    addToCart({
      productId: product.id,
      variantId: activeVariant?.id || null,
      title: product.title,
      variantTitle: activeVariant?.title || null,
      slug: product.slug,
      imageUrl: displayImage,
      unitPrice: price,
      compareAtPrice: hasDiscount ? compareAt : null,
      quantity: qty,
      maxStock: stock,
      cjVid: activeVariant?.cj_vid || null,
    });
    if (redirectCheckout) router.push('/checkout');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevState({ status: 'submitting' });
    const res = await apiFetch('/api/reviews', {
      method: 'POST',
      body: JSON.stringify({
        product_id: product.id,
        rating: revRating,
        title: revTitle || undefined,
        comment: revComment,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setRevState({ status: 'error', msg: data.error || 'Please sign in to submit a review.' });
      return;
    }
    setRevState({ status: 'done', msg: data.message });
    setRevTitle('');
    setRevComment('');
  };

  return (
    <div className="container-app py-12 lg:py-20 space-y-20">
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        {/* Large Editorial Image Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-brand-surface border border-brand-border/60">
            {displayImage ? (
              <Image
                src={displayImage}
                alt={product.title}
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 58vw"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-brand-subtle">
                No Image Available
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="grid grid-cols-5 gap-3">
              {images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImage(img.url)}
                  className={`relative aspect-square overflow-hidden rounded-xl border transition ${
                    displayImage === img.url ? 'border-brand-ink' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <Image src={img.url} alt={img.alt_text || product.title} fill className="object-cover" sizes="120px" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Minimalist Purchase Panel */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28 space-y-7">
            <div>
              {product.category && <span className="eyebrow">{product.category.name}</span>}
              <h1 className="mt-2 font-display text-3xl font-semibold text-brand-ink sm:text-4xl leading-tight">
                {product.title}
              </h1>
              {product.review_count > 0 && (
                <div className="mt-3 flex items-center gap-1.5 text-xs text-brand-muted">
                  <Star className="h-3.5 w-3.5 fill-brand-ink text-brand-ink" />
                  <span className="font-semibold text-brand-ink">{Number(product.rating_avg).toFixed(1)}</span>
                  <span>({product.review_count} verified reviews)</span>
                </div>
              )}
            </div>

            <div className="flex items-baseline gap-3 border-b border-brand-border pb-6">
              <span className="font-display text-2xl font-semibold text-brand-ink">
                {formatPrice(price)}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-base text-brand-subtle line-through">{formatPrice(compareAt)}</span>
                  <span className="rounded-full bg-brand-stone px-3 py-0.5 text-[11px] font-medium uppercase tracking-wider text-brand-ink">
                    Save {Math.round(((compareAt - price) / compareAt) * 100)}%
                  </span>
                </>
              )}
            </div>

            {product.short_description && (
              <p className="text-sm leading-relaxed text-brand-muted">{product.short_description}</p>
            )}

            {variants.length > 0 && (
              <div className="space-y-3">
                <span className="eyebrow">
                  Option — <span className="text-brand-ink">{activeVariant?.title}</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`rounded-full border px-4 py-2 text-xs font-medium transition ${
                        v.id === selectedVariantId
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

            <div className="text-xs font-medium uppercase tracking-[0.12em]">
              <span className={outOfStock ? 'text-rose-700' : 'text-emerald-800'}>
                {outOfStock ? 'Currently Sold Out' : `In Stock (${stock} units tracked)`}
              </span>
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex gap-3">
                <div className="inline-flex items-center rounded-full border border-brand-border px-2">
                  <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-2.5 text-brand-muted hover:text-brand-ink">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-3 text-sm font-medium">{qty}</span>
                  <button type="button" onClick={() => setQty((q) => Math.min(Math.max(1, stock), q + 1))} className="p-2.5 text-brand-muted hover:text-brand-ink">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => handleAdd(false)}
                  className="btn-primary flex-1 py-3.5"
                >
                  <ShoppingBag className="h-4 w-4 stroke-[1.5]" /> Add to Bag
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-brand-border hover:border-brand-ink transition"
                  aria-label="Wishlist"
                >
                  <Heart className={`h-4 w-4 stroke-[1.5] ${isWishlisted(product.id) ? 'fill-brand-ink text-brand-ink' : ''}`} />
                </button>
              </div>
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => handleAdd(true)}
                className="btn-outline w-full py-3.5"
              >
                Buy Now
              </button>
            </div>

            {/* Delivery & Security Panel */}
            <div className="space-y-3.5 rounded-2xl bg-brand-surface p-5 text-xs text-brand-muted border border-brand-border/60">
              <div className="flex items-start gap-3">
                <Truck className="h-4 w-4 shrink-0 stroke-[1.5] text-brand-ink mt-0.5" />
                <div>
                  <p className="font-semibold text-brand-ink uppercase tracking-wider text-[11px]">International Delivery</p>
                  <p className="mt-0.5 leading-relaxed">
                    {product.shipping_min_days && product.shipping_max_days
                      ? `Estimated ${product.shipping_min_days}–${product.shipping_max_days} business days (carrier dependent).`
                      : 'Live shipping options and estimates are displayed at checkout for your country.'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 border-t border-brand-border/70 pt-3.5">
                <ShieldCheck className="h-4 w-4 shrink-0 stroke-[1.5] text-brand-ink mt-0.5" />
                <div>
                  <p className="font-semibold text-brand-ink uppercase tracking-wider text-[11px]">Secure Verification</p>
                  <p className="mt-0.5">Encrypted tokenized checkout confirmed via signed webhooks.</p>
                </div>
              </div>
            </div>

            {product.benefits && product.benefits.length > 0 && (
              <ul className="space-y-2.5 border-t border-brand-border pt-6">
                {product.benefits.map((b, idx) => (
                  <li key={idx} className="flex items-center gap-2.5 text-sm text-brand-charcoal">
                    <Check className="h-4 w-4 shrink-0 stroke-[1.5] text-brand-ink" /> {b}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Editorial Description & Specs */}
      <div className="grid gap-12 border-t border-brand-border pt-16 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-5">
          <p className="eyebrow">Details</p>
          <h2 className="font-display text-2xl font-semibold">About this object</h2>
          <div className="max-w-2xl text-sm leading-relaxed text-brand-muted whitespace-pre-line sm:text-base">
            {product.description || 'Detailed product notes will be updated shortly.'}
          </div>
        </div>
        {product.specifications && product.specifications.length > 0 && (
          <div className="lg:col-span-5 space-y-4">
            <p className="eyebrow">Technical Sheet</p>
            <h3 className="font-display text-xl font-semibold">Specifications</h3>
            <dl className="divide-y divide-brand-border border-y border-brand-border">
              {product.specifications.map((s, i) => (
                <div key={i} className="flex justify-between gap-4 py-3.5 text-sm">
                  <dt className="text-brand-muted">{s.label}</dt>
                  <dd className="font-medium text-brand-ink text-right">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      {/* Product FAQs */}
      {product.faqs && product.faqs.length > 0 && (
        <div className="border-t border-brand-border pt-16 max-w-3xl">
          <p className="eyebrow mb-2">Common Questions</p>
          <h2 className="font-display text-2xl font-semibold mb-6">FAQs</h2>
          <div className="divide-y divide-brand-border border-y border-brand-border">
            {product.faqs.map((f, idx) => (
              <div key={idx}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="flex w-full items-center justify-between py-5 text-left text-sm font-medium text-brand-ink"
                >
                  {f.question}
                  <ChevronDown className={`h-4 w-4 transition ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === idx && (
                  <p className="pb-5 text-sm leading-relaxed text-brand-muted">{f.answer}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Genuine Verified Reviews */}
      <div className="grid gap-12 border-t border-brand-border pt-16 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <div>
            <p className="eyebrow mb-2">Verified Voices</p>
            <h2 className="font-display text-2xl font-semibold">Customer Reviews</h2>
          </div>
          {reviews.length === 0 ? (
            <p className="rounded-2xl border border-brand-border bg-brand-surface p-8 text-sm text-brand-muted">
              No verified reviews yet. We only publish authentic reviews submitted by real customers or verified imports.
            </p>
          ) : (
            <div className="divide-y divide-brand-border border-y border-brand-border">
              {reviews.map((r) => (
                <div key={r.id} className="py-6 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-brand-ink text-brand-ink" />
                      ))}
                    </div>
                    {r.verified_purchase && (
                      <span className="text-[10px] font-semibold uppercase tracking-widest text-emerald-800">
                        Verified Purchase
                      </span>
                    )}
                  </div>
                  {r.title && <h4 className="font-medium text-sm text-brand-ink">{r.title}</h4>}
                  <p className="text-sm leading-relaxed text-brand-muted">{r.comment}</p>
                  <p className="text-xs text-brand-subtle">— {r.author_name}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="lg:col-span-5">
          <form onSubmit={handleReviewSubmit} className="rounded-3xl bg-brand-surface border border-brand-border/70 p-7 space-y-4">
            <h3 className="font-display text-lg font-semibold">Share your experience</h3>
            <p className="text-xs text-brand-muted">Requires a signed-in customer account. Moderated before publishing.</p>
            <div>
              <label className="eyebrow">Rating</label>
              <select value={revRating} onChange={(e) => setRevRating(Number(e.target.value))} className="input-field mt-1.5">
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="eyebrow">Title</label>
              <input value={revTitle} onChange={(e) => setRevTitle(e.target.value)} className="input-field mt-1.5" placeholder="Optional headline" />
            </div>
            <div>
              <label className="eyebrow">Review</label>
              <textarea required rows={3} value={revComment} onChange={(e) => setRevComment(e.target.value)} className="input-field mt-1.5" />
            </div>
            <button type="submit" disabled={revState.status === 'submitting'} className="btn-primary w-full">
              {revState.status === 'submitting' ? 'Submitting...' : 'Submit Review'}
            </button>
            {revState.msg && (
              <p className={`text-xs ${revState.status === 'done' ? 'text-emerald-800' : 'text-rose-700'}`}>
                {revState.msg}
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <div className="border-t border-brand-border pt-16">
          <p className="eyebrow mb-2">You May Also Appreciate</p>
          <h2 className="font-display text-2xl font-semibold mb-8">Related Objects</h2>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      )}
    </div>
  );
}
