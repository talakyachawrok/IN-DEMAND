import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { cjImportSchema } from '@/backend/security/validation';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { slugify } from '@/lib/utils';
import { writeAuditLog } from '@/backend/services/audit';

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const body = await request.json().catch(() => null);
  const parsed = cjImportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid import payload' }, { status: 400 });
  }
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: 'Supabase service role client required.' }, { status: 503 });
  }
  const data = parsed.data;
  const { data: existingMap } = await admin
    .from('cj_product_mappings')
    .select('product_id')
    .eq('cj_pid', data.cj_pid)
    .maybeSingle();
  if (existingMap) {
    return NextResponse.json({ error: `CJ product (${data.cj_pid}) is already imported.` }, { status: 409 });
  }

  const slug = `${slugify(data.slug || data.title)}-${Date.now().toString(36).slice(-4)}`;
  const { data: product, error: prodErr } = await admin
    .from('products')
    .insert({
      title: data.title,
      slug,
      short_description: data.short_description || null,
      description: data.description || null,
      category_id: data.category_id || null,
      sku: data.sku || `CJ-${data.cj_pid.slice(0, 12)}`,
      cost_price: data.cost_price,
      shipping_estimate_cost: data.shipping_estimate_cost,
      ad_allowance: data.ad_allowance,
      payment_fee_estimate: data.payment_fee_estimate,
      selling_price: data.selling_price,
      compare_at_price: data.compare_at_price || null,
      status: data.status || 'draft',
      is_trending: data.is_trending,
      is_best_seller: data.is_best_seller,
      is_new_arrival: data.is_new_arrival,
      is_featured: data.is_featured,
      tags: data.tags,
      specifications: data.specifications,
      benefits: data.benefits,
      faqs: data.faqs,
      weight_grams: data.weight_grams || null,
      shipping_min_days: data.shipping_min_days || null,
      shipping_max_days: data.shipping_max_days || null,
      supplier_source: 'cjdropshipping',
      seo_title: data.seo_title || data.title,
      seo_description: data.seo_description || data.short_description || null,
      published_at: data.status === 'published' ? new Date().toISOString() : null,
    })
    .select()
    .single();

  if (prodErr || !product) {
    return NextResponse.json({ error: prodErr?.message || 'Failed to import product' }, { status: 500 });
  }

  await admin.from('cj_product_mappings').insert({
    product_id: product.id,
    cj_pid: data.cj_pid,
    cj_product_name: data.cj_product_name || data.title,
    cj_category_id: data.cj_category_id || null,
    cj_sell_price: data.cj_sell_price ?? data.cost_price,
    raw_metadata: data.raw_metadata || null,
    last_synced_at: new Date().toISOString(),
    sync_status: 'synced',
  });

  if (data.images.length > 0) {
    await admin.from('product_images').insert(
      data.images.map((img, idx) => ({
        product_id: product.id,
        url: img.url,
        alt_text: img.alt_text || data.title,
        sort_order: idx,
        is_primary: img.is_primary ?? idx === 0,
      }))
    );
  }

  if (data.variants.length > 0) {
    const { data: insertedVariants } = await admin
      .from('product_variants')
      .insert(
        data.variants.map((v) => ({
          product_id: product.id,
          title: v.title,
          sku: v.sku || null,
          cj_vid: v.cj_vid || null,
          option1_name: v.option1_name || null,
          option1_value: v.option1_value || null,
          option2_name: v.option2_name || null,
          option2_value: v.option2_value || null,
          color: v.color || null,
          size: v.size || null,
          image_url: v.image_url || null,
          cost_price: v.cost_price,
          selling_price: v.selling_price,
          compare_at_price: v.compare_at_price || null,
          weight_grams: v.weight_grams || null,
          stock_quantity: v.stock_quantity,
          is_active: true,
        }))
      )
      .select();

    if (insertedVariants && insertedVariants.length > 0) {
      await admin.from('inventory').insert(
        insertedVariants.map((v) => ({
          product_id: product.id,
          variant_id: v.id,
          warehouse_code: 'CJ_GLOBAL',
          quantity_available: v.stock_quantity,
          cj_inventory: v.stock_quantity,
          last_synced_at: new Date().toISOString(),
        }))
      );
    }
  }

  await writeAuditLog({
    actorUserId: auth.session.userId,
    actorEmail: auth.session.email,
    action: 'cj_product_imported',
    entityType: 'product',
    entityId: product.id,
    details: { cj_pid: data.cj_pid, status: product.status },
  });

  return NextResponse.json({ ok: true, product });
}
