import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { writeAuditLog } from '@/backend/services/audit';

export async function PATCH(request: NextRequest, context: { params: { id: string } }) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const body = await request.json().catch(() => ({}));
  const allowed: Record<string, unknown> = {};
  for (const key of [
    'title', 'short_description', 'description', 'category_id', 'selling_price',
    'compare_at_price', 'cost_price', 'shipping_estimate_cost', 'ad_allowance',
    'status', 'is_trending', 'is_best_seller', 'is_new_arrival', 'is_featured',
    'tags', 'seo_title', 'seo_description',
  ]) {
    if (key in body) allowed[key] = body[key];
  }
  if (allowed.status === 'published') allowed.published_at = new Date().toISOString();

  const { data, error } = await admin.from('products').update(allowed).eq('id', context.params.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await writeAuditLog({
    actorUserId: auth.session.userId,
    actorEmail: auth.session.email,
    action: 'product_updated',
    entityType: 'product',
    entityId: context.params.id,
    details: allowed,
  });
  return NextResponse.json({ ok: true, product: data });
}

export async function DELETE(_request: NextRequest, context: { params: { id: string } }) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const { error } = await admin.from('products').delete().eq('id', context.params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await writeAuditLog({
    actorUserId: auth.session.userId,
    actorEmail: auth.session.email,
    action: 'product_deleted',
    entityType: 'product',
    entityId: context.params.id,
  });
  return NextResponse.json({ ok: true });
}
