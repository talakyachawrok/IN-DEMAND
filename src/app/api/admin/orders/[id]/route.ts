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
  const updates: Record<string, unknown> = {};
  if (body.order_status) updates.order_status = body.order_status;
  if (body.notes !== undefined) updates.notes = body.notes;
  if (body.tracking_number) {
    // Allow admin to manually store a verified tracking number
    const { data: existingShip } = await admin.from('shipments').select('id').eq('order_id', context.params.id).maybeSingle();
    if (existingShip) {
      await admin.from('shipments').update({
        tracking_number: body.tracking_number,
        carrier: body.carrier || null,
        status: 'in_transit',
        shipped_at: new Date().toISOString(),
      }).eq('id', existingShip.id);
    } else {
      await admin.from('shipments').insert({
        order_id: context.params.id,
        tracking_number: body.tracking_number,
        carrier: body.carrier || null,
        status: 'in_transit',
        shipped_at: new Date().toISOString(),
      });
    }
    updates.order_status = updates.order_status || 'shipped';
    updates.fulfillment_status = 'shipped';
  }

  if (Object.keys(updates).length > 0) {
    await admin.from('orders').update(updates).eq('id', context.params.id);
  }

  await writeAuditLog({
    actorUserId: auth.session.userId,
    actorEmail: auth.session.email,
    action: 'order_updated',
    entityType: 'order',
    entityId: context.params.id,
    details: { ...updates, tracking_number: body.tracking_number },
  });

  const { data: updated } = await admin
    .from('orders')
    .select('*, items:order_items(*), shipments(*)')
    .eq('id', context.params.id)
    .single();
  return NextResponse.json({ ok: true, order: updated });
}
