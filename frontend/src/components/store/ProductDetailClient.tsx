'use client';

import { apiFetch } from '@/lib/api';

import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ShoppingBag,
  Zap,
  Heart,
  Truck,
  ShieldCheck,
  Star,
  Check,
  ChevronDown,
  Minus,
  Plus,
} from 'lucide-react';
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

  // Review submission state
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revState, setRevState] = useState<{ status: 'idle' | 'submitting' | 'done' | 'error'; msg?: string }>({ status: 'idle' });

  const activeVariant = variants.find((v) => v.id === selectedVariantId) || null;
  const price = Number(activeVariant?.selling_price ?? product.selling_price);
  const compareAt = Number(activeVariant?.compare_at_price ?? product.compare_at_price ?? 0);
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
      compareAtPrice: compareAt > price ? compareAt : null,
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
      headers: { 'Content-Type': 'application/json' },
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
    <div className="container-app py-12 space-y-16">
      <div className="grid gap-10 lg:grid-cols-12">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative aspect-square overflow-hidden rounded-3xl border border-gray-100 bg-brand-surface">
            {displayImage ? (
              <Image
                src={displayImage}
                alt={product.title}
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm text-gray-400">
                No Image Available
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="grid grid-cols-5 gap-2.5">
              {images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImage(img.url)}
                  className={`relative aspect-square overflow-hidden rounded-xl border-2 transition ${
                    displayImage === img.url ? 'border-brand-blue' : 'border-transparent'
                  }`}
                >
                  <Image src={img.url} alt={img.alt_text || product.title} fill className="object-cover" sizes="100px" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            {product.category && (
              <span className="text-xs font-bold uppercase tracking-wider text-brand-blue">
                {product.category.name}
              </span>
            )}
            <h1 className="mt-1 font-display text-3xl font-extrabold text-brand-ink sm:text-4xl">
              {product.title}
            </h1>
            {product.review_count > 0 && (
              <div className="mt-2 flex items-center gap-1.5 text-sm">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="font-bold">{Number(product.rating_avg).toFixed(1)}</span>
                <span className="text-gray-500">({product.review_count} verified reviews)</span>
              </div>
            )}
          </div>

          <div className="flex items-baseline gap-3">
            <span className="font-display text-3xl font-extrabold text-brand-ink">
              {formatPrice(price)}
            </span>
            {compareAt > price && (
              <>
                <span className="text-lg text-gray-400 line-through">{formatPrice(compareAt)}</span>
                <span className="rounded-full bg-brand-orange-light px-2.5 py-0.5 text-xs font-bold text-brand-orange">
                  Save {Math.round(((compareAt - price) / compareAt) * 100)}%
                </span>
              </>
            )}
          </div>

          {product.short_description && (
            <p className="text-sm leading-relaxed text-gray-600">{product.short_description}</p>
          )}

          {/* Variants */}
          {variants.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Select Option: <span className="text-brand-ink">{activeVariant?.title}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      v.id === selectedVariantId
                        ? 'border-brand-blue bg-brand-blue-light text-brand-blue'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-gray-400'
                    }`}
                  >
                    {v.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Availability */}
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className={`h-2 w-2 rounded-full ${outOfStock ? 'bg-rose-500' : 'bg-emerald-500'}`} />
            <span className={outOfStock ? 'text-rose-600' : 'text-emerald-700'}>
              {outOfStock ? 'Currently Out of Stock' : `Available (${stock} units tracked)`}
            </span>
          </div>

          {/* Quantity + CTAs */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="inline-flex items-center justify-between rounded-xl border border-gray-200 px-2 sm:w-32">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-2.5 text-gray-600">
                <Minus className="h-4 w-4" />
              </button>
              <span className="text-sm font-bold">{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(Math.max(1, stock), q + 1))} className="p-2.5 text-gray-600">
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => handleAdd(false)}
              className="btn-primary flex-1 py-3.5"
            >
              <ShoppingBag className="h-4 w-4" /> Add to Cart
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className="btn-outline px-4 py-3.5"
              aria-label="Wishlist"
            >
              <Heart className={`h-4 w-4 ${isWishlisted(product.id) ? 'fill-brand-orange text-brand-orange' : ''}`} />
            </button>
          </div>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => handleAdd(true)}
            className="btn-orange w-full py-3.5"
          >
            <Zap className="h-4 w-4" /> Buy Now
          </button>

          {/* Shipping & Guarantee Info */}
          <div className="grid gap-3 rounded-2xl border border-gray-100 bg-brand-surface p-4 text-xs text-gray-600 sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <Truck className="h-4 w-4 shrink-0 text-brand-blue mt-0.5" />
              <div>
                <p className="font-bold text-brand-ink">International Shipping</p>
                <p>
                  {product.shipping_min_days && product.shipping_max_days
                    ? `Estimated ${product.shipping_min_days}–${product.shipping_max_days} business days (carrier dependent).`
                    : 'Rates & estimates calculated at checkout for your country.'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-brand-blue mt-0.5" />
              <div>
                <p className="font-bold text-brand-ink">Verified Checkout</p>
                <p>Encrypted payments with server-side webhook confirmation.</p>
              </div>
            </div>
          </div>

          {product.benefits && product.benefits.length > 0 && (
            <ul className="space-y-2 pt-2">
              {product.benefits.map((b, idx) => (
                <li key={idx} className="flex items-center gap-2 text-sm text-gray-700">
                  <Check className="h-4 w-4 shrink-0 text-brand-blue" /> {b}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Description & Specs */}
      <div className="grid gap-10 border-t border-gray-100 pt-12 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-2xl font-extrabold">Product Details</h2>
          <div className="prose prose-sm max-w-none text-gray-600 whitespace-pre-line">
            {product.description || 'Detailed product information will be updated shortly.'}
          </div>
        </div>
        {product.specifications && product.specifications.length > 0 && (
          <div className="lg:col-span-5">
            <h3 className="font-display text-xl font-bold mb-4">Specifications</h3>
            <dl className="divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-brand-surface">
              {product.specifications.map((s, i) => (
                <div key={i} className="flex justify-between gap-4 px-4 py-3 text-sm">
                  <dt className="font-medium text-gray-500">{s.label}</dt>
                  <dd className="font-semibold text-brand-ink text-right">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      {/* Product FAQs */}
      {product.faqs && product.faqs.length > 0 && (
        <div className="border-t border-gray-100 pt-12">
          <h2 className="font-display text-2xl font-extrabold mb-6">Frequently Asked Questions</h2>
          <div className="space-y-3 max-w-3xl">
            {product.faqs.map((f, idx) => (
              <div key={idx} className="rounded-2xl border border-gray-100 bg-white">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-brand-ink"
                >
                  {f.question}
                  <ChevronDown className={`h-4 w-4 transition ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === idx && (
                  <p className="px-5 pb-4 text-sm text-gray-600">{f.answer}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Genuine Reviews */}
      <div className="border-t border-gray-100 pt-12 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-5">
          <h2 className="font-display text-2xl font-extrabold">Customer Reviews</h2>
          {reviews.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-gray-200 bg-brand-surface p-6 text-sm text-gray-500">
              No verified customer reviews yet. We only publish genuine reviews submitted by customers or verified imports.
            </p>
          ) : (
            <div className="space-y-4">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-2xl border border-gray-100 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    {r.verified_purchase && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                        Verified Purchase
                      </span>
                    )}
                  </div>
                  {r.title && <h4 className="mt-2 font-bold text-sm">{r.title}</h4>}
                  <p className="mt-1 text-sm text-gray-600">{r.comment}</p>
                  <p className="mt-2 text-xs text-gray-400">— {r.author_name}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="lg:col-span-5">
          <form onSubmit={handleReviewSubmit} className="rounded-2xl border border-gray-100 bg-brand-surface p-6 space-y-4">
            <h3 className="font-display text-lg font-bold">Write a Review</h3>
            <p className="text-xs text-gray-500">Requires a customer account. All reviews are moderated before publishing.</p>
            <div>
              <label className="text-xs font-semibold text-gray-700">Rating</label>
              <select value={revRating} onChange={(e) => setRevRating(Number(e.target.value))} className="input-field mt-1">
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-700">Title (optional)</label>
              <input value={revTitle} onChange={(e) => setRevTitle(e.target.value)} className="input-field mt-1" />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-700">Review</label>
              <textarea required rows={3} value={revComment} onChange={(e) => setRevComment(e.target.value)} className="input-field mt-1" />
            </div>
            <button type="submit" disabled={revState.status === 'submitting'} className="btn-dark w-full">
              {revState.status === 'submitting' ? 'Submitting...' : 'Submit Review'}
            </button>
            {revState.msg && (
              <p className={`text-xs font-medium ${revState.status === 'done' ? 'text-emerald-700' : 'text-rose-600'}`}>
                {revState.msg}
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <div className="border-t border-gray-100 pt-12">
          <h2 className="font-display text-2xl font-extrabold mb-6">Related Products</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      )}
    </div>
  );
}
