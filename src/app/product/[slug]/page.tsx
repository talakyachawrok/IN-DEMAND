import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { StoreShell } from '@/frontend/components/layout/StoreShell';
import { ProductDetailClient } from '@/frontend/components/store/ProductDetailClient';
import { getApprovedReviews, getProductBySlug, getRelatedProducts } from '@/backend/services/catalog';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const product = await getProductBySlug(params.slug);
  if (!product) return { title: 'Product Not Found' };
  const img = product.images?.find((i) => i.is_primary)?.url || product.images?.[0]?.url;
  return {
    title: product.seo_title || product.title,
    description: product.seo_description || product.short_description || undefined,
    openGraph: {
      title: product.seo_title || product.title,
      description: product.seo_description || product.short_description || undefined,
      images: img ? [img] : [],
    },
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const product = await getProductBySlug(params.slug);
  if (!product) notFound();

  const [reviews, related] = await Promise.all([
    getApprovedReviews(product.id),
    getRelatedProducts(product, 4),
  ]);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.short_description || product.description || undefined,
    image: (product.images || []).map((i) => i.url),
    sku: product.sku || undefined,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'USD',
      price: Number(product.selling_price).toFixed(2),
      availability: 'https://schema.org/InStock',
    },
    ...(product.review_count > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: product.rating_avg,
            reviewCount: product.review_count,
          },
        }
      : {}),
  };

  return (
    <StoreShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProductDetailClient product={product} reviews={reviews} related={related} />
    </StoreShell>
  );
}
