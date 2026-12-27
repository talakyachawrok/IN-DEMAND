import { NextRequest, NextResponse } from 'next/server';
import { getPublishedProducts } from '@/backend/services/catalog';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const sortParam = sp.get('sort') || 'newest';
  const sort = ['newest', 'price_asc', 'price_desc', 'popular'].includes(sortParam)
    ? (sortParam as 'newest' | 'price_asc' | 'price_desc' | 'popular')
    : 'newest';

  const result = await getPublishedProducts({
    categorySlug: sp.get('category') || undefined,
    search: sp.get('q') || undefined,
    trending: sp.get('trending') === 'true',
    bestSeller: sp.get('bestSeller') === 'true',
    newArrival: sp.get('newArrival') === 'true',
    minPrice: sp.get('minPrice') ? Number(sp.get('minPrice')) : undefined,
    maxPrice: sp.get('maxPrice') ? Number(sp.get('maxPrice')) : undefined,
    inStockOnly: sp.get('inStock') === 'true',
    sort,
    limit: sp.get('limit') ? Number(sp.get('limit')) : 24,
    offset: sp.get('offset') ? Number(sp.get('offset')) : 0,
  });

  return NextResponse.json(result);
}
