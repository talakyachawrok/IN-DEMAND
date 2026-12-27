import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { submitOrderToCJ } from '@/backend/services/fulfillment';
import { cjGetOrderDetail, cjGetTrackInfo, isCJReady } from '@/backend/cj/client';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { sendShipmentEmail } from '@/backend/email/client';

export async function POST(request: NextRequest, context: { params: { id: string } }) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  const body = await request.json().catch(() => ({}));

  if (body?.action === 'sync') {
    const admin = createAdminSupabaseClient();
    if (!admin || !isCJReady()) {
      return NextResponse.json({ error: 'CJ API or Supabase not configured.' }, { status: 503 });
    }
    const { data: order } = await admin.from('orders').select('*, shipments(*)').eq('id', context.params.id).single();
    if (!order?.cj_order_id) {
      return NextResponse.json({ error: 'Order has not been submitted to CJ yet.' }, { status: 400 });
    }
    try {
      const detail = await cjGetOrderDetail(order.cj_order_id);
      const trackNum = detail?.trackNumber || null;
      await admin.from('orders').update({
        cj_order_status: detail?.orderStatus || order.cj_order_status,
        ...(trackNum ? { order_status: 'shipped', fulfillment_status: 'shipped' } : {}),
      }).eq('id', order.id);

      if (trackNum) {
        const { data: ship } = await admin.from('shipments').select('id, tracking_number').eq('order_id', order.id).maybeSingle();
        if (ship) {
          await admin.from('shipments').update({
            tracking_number: trackNum,
            carrier: detail?.logisticName || null,
            last_synced_at: new Date().toISOString(),
          }).eq('id', ship.id);
        }
        if (!ship?.tracking_number) {
          await sendShipmentEmail({
            to: order.customer_email,
            customerName: order.customer_name,
            orderNumber: order.order_number,
            trackingNumber: trackNum,
            carrier: detail?.logisticName,
          });
        }
        await cjGetTrackInfo([trackNum]).catch(() => null);
      }
      return NextResponse.json({ ok: true, detail });
    } catch (err) {
      return NextResponse.json({ error: err instanceof Error ? err.message : 'Sync failed' }, { status: 502 });
    }
  }

  const result = await submitOrderToCJ({
    orderId: context.params.id,
    logisticName: body?.logisticName,
    actorUserId: auth.session.userId,
    actorEmail: auth.session.email,
    forceRetry: Boolean(body?.forceRetry),
  });

  if (!result.success) {
    return NextResponse.json({ error: result.error || result.skippedReason }, { status: 400 });
  }
  return NextResponse.json({ ok: true, ...result });
}
