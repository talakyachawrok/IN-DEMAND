import { DEFAULT_CATEGORIES } from '@/lib/constants';
import { Category, Product, Review } from '@/types';

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export async function getCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${API_BASE}/api/categories`, { cache: 'no-store' });
    if (!res.ok) return DEFAULT_CATEGORIES;
    const data = await res.json();
    return Array.isArray(data.categories) && data.categories.length > 0
      ? (data.categories as Category[])
      : DEFAULT_CATEGORIES;
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

export async function getPublishedProducts(filters: {
  categorySlug?: string;
  search?: string;
  trending?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
  sort?: string;
  limit?: number;
} = {}): Promise<{ products: Product[]; total: number; dbConnected: boolean }> {
  try {
    const qs = new URLSearchParams();
    if (filters.categorySlug) qs.set('category', filters.categorySlug);
    if (filters.search) qs.set('q', filters.search);
    if (filters.trending) qs.set('trending', 'true');
    if (filters.bestSeller) qs.set('bestSeller', 'true');
    if (filters.newArrival) qs.set('newArrival', 'true');
    if (filters.sort) qs.set('sort', filters.sort);
    if (filters.limit) qs.set('limit', String(filters.limit));

    const res = await fetch(`${API_BASE}/api/products?${qs.toString()}`, { cache: 'no-store' });
    if (!res.ok) return { products: [], total: 0, dbConnected: false };
    return await res.json();
  } catch {
    return { products: [], total: 0, dbConnected: false };
  }
}

export async function getProductBundleBySlug(
  slug: string
): Promise<{ product: Product; reviews: Review[]; related: Product[] } | null> {
  try {
    const res = await fetch(`${API_BASE}/api/products/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
