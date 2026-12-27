import { createServerSupabaseClient } from '@/backend/supabase/server';
import { DEFAULT_CATEGORIES } from '@/lib/constants';
import { Category, Product, Review } from '@/types';

/**
 * Server-side catalog data access layer.
 * Uses real Supabase PostgreSQL queries when configured.
 * NEVER fabricates fake products, fake reviews, or fake stock counts.
 */

export async function getCategories(): Promise<Category[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return DEFAULT_CATEGORIES;

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error || !data || data.length === 0) return DEFAULT_CATEGORIES;
  return data as Category[];
}

export interface ProductFilterOptions {
  categorySlug?: string;
  search?: string;
  trending?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
  featured?: boolean;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'popular';
  limit?: number;
  offset?: number;
}

export async function getPublishedProducts(
  filters: ProductFilterOptions = {}
): Promise<{ products: Product[]; total: number; dbConnected: boolean }> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { products: [], total: 0, dbConnected: false };
  }

  let categoryId: string | null = null;
  if (filters.categorySlug) {
    const { data: cat } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', filters.categorySlug)
      .maybeSingle();
    if (!cat) return { products: [], total: 0, dbConnected: true };
    categoryId = cat.id;
  }

  let query = supabase
    .from('products')
    .select(
      '*, category:categories(*), images:product_images(*), variants:product_variants(*)',
      { count: 'exact' }
    )
    .eq('status', 'published');

  if (categoryId) query = query.eq('category_id', categoryId);
  if (filters.trending) query = query.eq('is_trending', true);
  if (filters.bestSeller) query = query.eq('is_best_seller', true);
  if (filters.newArrival) query = query.eq('is_new_arrival', true);
  if (filters.featured) query = query.eq('is_featured', true);
  if (typeof filters.minPrice === 'number')
    query = query.gte('selling_price', filters.minPrice);
  if (typeof filters.maxPrice === 'number')
    query = query.lte('selling_price', filters.maxPrice);
  if (filters.search) {
    const term = filters.search.trim().replace(/[%_]/g, '');
    query = query.or(`title.ilike.%${term}%,short_description.ilike.%${term}%,description.ilike.%${term}%`);
  }

  switch (filters.sort) {
    case 'price_asc':
      query = query.order('selling_price', { ascending: true });
      break;
    case 'price_desc':
      query = query.order('selling_price', { ascending: false });
      break;
    case 'popular':
      query = query.order('sales_count', { ascending: false });
      break;
    default:
      query = query.order('created_at', { ascending: false });
  }

  const limit = Math.min(filters.limit || 24, 60);
  const offset = filters.offset || 0;
  query = query.range(offset, offset + limit - 1);

  const { data, count, error } = await query;
  if (error || !data) {
    return { products: [], total: 0, dbConnected: true };
  }

  let products = data as Product[];
  if (filters.inStockOnly) {
    products = products.filter((p) =>
      p.variants && p.variants.length > 0
        ? p.variants.some((v) => v.is_active && v.stock_quantity > 0)
        : true
    );
  }

  return { products, total: count || products.length, dbConnected: true };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('products')
    .select('*, category:categories(*), images:product_images(*), variants:product_variants(*)')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (error || !data) return null;
  return data as Product;
}

export async function getApprovedReviews(productId: string): Promise<Review[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from('reviews')
    .select('*')
    .eq('product_id', productId)
    .eq('status', 'approved')
    .order('created_at', { ascending: false });

  return (data as Review[]) || [];
}

export async function getRelatedProducts(
  product: Product,
  limit = 4
): Promise<Product[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  let query = supabase
    .from('products')
    .select('*, images:product_images(*), variants:product_variants(*)')
    .eq('status', 'published')
    .neq('id', product.id)
    .limit(limit);

  if (product.category_id) {
    query = query.eq('category_id', product.category_id);
  }

  const { data } = await query;
  return (data as Product[]) || [];
}
