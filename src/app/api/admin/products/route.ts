import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { productCreateSchema } from '@/backend/security/validation';
import { slugify } from '@/lib/utils';
import { writeAuditLog } from '@/backend/services/audit';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ products: [], configured: false });

  const { data, error } = await admin
    .from('products')
    .select('*, category:categories(id,name,slug), images:product_images(*), variants:product_variants(*), cj_mapping:cj_product_mappings(cj_pid,last_synced_at,sync_status)')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ configured: true, products: data || [] });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const body = await request.json().catch(() => null);
  const parsed = productCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid product' }, { status: 400 });
  }

  const d = parsed.data;
  const slug = `${slugify(d.slug || d.title)}-${Date.now().toString(36).slice(-4)}`;
  const { data: product, error } = await admin
    .from('products')
    .insert({
      title: d.title,
      slug,
      short_description: d.short_description || null,
      description: d.description || null,
      category_id: d.category_id || null,
      sku: d.sku || null,
      cost_price: d.cost_price,
      shipping_estimate_cost: d.shipping_estimate_cost,
      ad_allowance: d.ad_allowance,
      payment_fee_estimate: d.payment_fee_estimate,
      selling_price: d.selling_price,
      compare_at_price: d.compare_at_price || null,
      status: d.status,
      is_trending: d.is_trending,
      is_best_seller: d.is_best_seller,
      is_new_arrival: d.is_new_arrival,
      is_featured: d.is_featured,
      tags: d.tags,
      specifications: d.specifications,
      benefits: d.benefits,
      faqs: d.faqs,
      weight_grams: d.weight_grams || null,
      shipping_min_days: d.shipping_min_days || null,
      shipping_max_days: d.shipping_max_days || null,
      seo_title: d.seo_title || d.title,
      seo_description: d.seo_description || d.short_description || null,
      supplier_source: 'manual',
      published_at: d.status === 'published' ? new Date().toISOString() : null,
    })
    .select()
    .single();

  if (error || !product) return NextResponse.json({ error: error?.message || 'Create failed' }, { status: 500 });

  if (d.images.length > 0) {
    await admin.from('product_images').insert(
      d.images.map((img, i) => ({
        product_id: product.id,
        url: img.url,
        alt_text: img.alt_text || d.title,
        sort_order: i,
        is_primary: img.is_primary ?? i === 0,
      }))
    );
  }
  if (d.variants.length > 0) {
    await admin.from('product_variants').insert(
      d.variants.map((v) => ({ ...v, product_id: product.id, is_active: true }))
    );
  }

  await writeAuditLog({
    actorUserId: auth.session.userId,
    actorEmail: auth.session.email,
    action: 'product_created',
    entityType: 'product',
    entityId: product.id,
    details: { title: product.title, status: product.status },
  });
  return NextResponse.json({ ok: true, product });
}
