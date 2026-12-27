import { NextRequest, NextResponse } from 'next/server';
import { trackOrderSchema } from '@/backend/security/validation';
import { checkRateLimit, getClientIp } from '@/backend/security/rate-limit';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { cjGetTrackInfo, isCJReady } from '@/backend/cj/client';

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`track:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many tracking requests. Please try again in a minute.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request' }, { status: 400 });
  }

  const parsed = trackOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Order number and valid email are required.' },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      {
        error:
          'Order tracking requires database configuration (Supabase). No tracking records can be retrieved until Supabase is connected.',
        configured: false,
      },
      { status: 503 }
    );
  }

  const { orderNumber, email } = parsed.data;

  const { data: order, error } = await admin
    .from('orders')
    .select(
      'id, order_number, customer_email, order_status, payment_status, fulfillment_status, shipping_country_code, shipping_method, created_at, updated_at, shipments(*, events:shipment_events(*))'
    )
    .ilike('order_number', orderNumber)
    .ilike('customer_email', email)
    .maybeSingle();

  if (error || !order) {
    return NextResponse.json(
      { error: 'No matching order was found for that order number and email address.' },
      { status: 404 }
    );
  }

  // Opportunistically refresh tracking from official CJ API when a real tracking number exists
  const shipments = (order.shipments || []) as Array<{
    id: string;
    tracking_number: string | null;
    carrier: string | null;
    logistic_name: string | null;
    status: string;
    shipped_at: string | null;
    delivered_at: string | null;
    last_synced_at: string | null;
    events: Array<{
      id: string;
      event_time: string;
      status: string;
      location: string | null;
      description: string;
    }>;
  }>;

  if (isCJReady()) {
    const trackNumbers = shipments
      .map((s) => s.tracking_number)
      .filter((t): t is string => Boolean(t));

    if (trackNumbers.length > 0) {
      try {
        const live = await cjGetTrackInfo(trackNumbers);
        if (Array.isArray(live)) {
          for (const info of live) {
            const match = shipments.find(
              (s) => s.tracking_number === info.trackingNumber
            );
            if (!match) continue;

            const updatedStatus = info.trackingStatus || match.status;
            await admin
              .from('shipments')
              .update({
                carrier: info.lastMileCarrier || info.logisticName || match.carrier,
                last_synced_at: new Date().toISOString(),
              })
              .eq('id', match.id);

            // Replace/merge verified events from CJ only
            if (Array.isArray(info.routes) && info.routes.length > 0) {
              const existingTimes = new Set(
                (match.events || []).map((e) => `${e.event_time}|${e.description}`)
              );
              const newRows = info.routes
                .filter((r) => r.acceptTime && r.remark)
                .filter(
                  (r) => !existingTimes.has(`${new Date(r.acceptTime!).toISOString()}|${r.remark}`)
                )
                .map((r) => ({
                  shipment_id: match.id,
                  event_time: new Date(r.acceptTime!).toISOString(),
                  status: updatedStatus,
                  location: r.acceptAddress || null,
                  description: r.remark!,
                  source: 'cjdropshipping',
                }));
              if (newRows.length > 0) {
                await admin.from('shipment_events').insert(newRows);
              }
            }
          }
        }
      } catch (cjErr) {
        console.warn('[TrackOrder] Live CJ tracking sync unavailable:', cjErr);
      }
    }
  }

  return NextResponse.json({
    order: {
      order_number: order.order_number,
      order_status: order.order_status,
      payment_status: order.payment_status,
      fulfillment_status: order.fulfillment_status,
      shipping_country_code: order.shipping_country_code,
      shipping_method: order.shipping_method,
      created_at: order.created_at,
      updated_at: order.updated_at,
      shipments,
    },
  });
}
