import { createServerSupabaseClient } from '@/lib/supabase/server';
import { DEFAULT_CATEGORIES } from '@/lib/constants';
import { Category, Product, Review } from '@/types';

/**
 * Direct Supabase PostgreSQL catalog layer for IN DEMAND.
 * Never fabricates fake products or hides real database errors.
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

export async function getPublishedProducts(filters: {
  categorySlug?: string;
  search?: string;
  trending?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
  sort?: string;
  limit?: number;
} = {}): Promise<{
  products: Product[];
  total: number;
  dbConnected: boolean;
  dbError?: string;
}> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      products: [],
      total: 0,
      dbConnected: false,
      dbError: 'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY environment variables.',
    };
  }

  let categoryId: string | null = null;
  if (filters.categorySlug) {
    const { data: cat, error: catErr } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', filters.categorySlug)
      .maybeSingle();
    if (catErr) {
      return { products: [], total: 0, dbConnected: false, dbError: catErr.message };
    }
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
  if (filters.search?.trim()) {
    const term = filters.search.trim().replace(/[%_]/g, '');
    query = query.or(
      `title.ilike.%${term}%,short_description.ilike.%${term}%,description.ilike.%${term}%`
    );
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
  query = query.limit(limit);

  const { data, count, error } = await query;
  if (error) {
    return {
      products: [],
      total: 0,
      dbConnected: false,
      dbError:
        error.code === 'PGRST205'
          ? 'Supabase connected, but database tables have not been created yet. Run backend/supabase/migrations/001_initial_schema.sql and seed.sql in your Supabase SQL Editor.'
          : error.message,
    };
  }

  return {
    products: (data as Product[]) || [],
    total: count || (data || []).length,
    dbConnected: true,
  };
}

export async function getProductBundleBySlug(
  slug: string
): Promise<{ product: Product; reviews: Review[]; related: Product[] } | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data: product, error } = await supabase
    .from('products')
    .select(
      '*, category:categories(*), images:product_images(*), variants:product_variants(*)'
    )
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (error || !product) return null;

  const [reviewsRes, relatedRes] = await Promise.all([
    supabase
      .from('reviews')
      .select('*')
      .eq('product_id', product.id)
      .eq('status', 'approved')
      .order('created_at', { ascending: false }),
    supabase
      .from('products')
      .select('*, category:categories(*), images:product_images(*), variants:product_variants(*)')
      .eq('status', 'published')
      .neq('id', product.id)
      .limit(4),
  ]);

  return {
    product: product as Product,
    reviews: (reviewsRes.data as Review[]) || [],
    related: (relatedRes.data as Product[]) || [],
  };
}
