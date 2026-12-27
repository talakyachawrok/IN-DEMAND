import { NextRequest, NextResponse } from 'next/server';
import { verifyPayPalWebhookSignature } from '@/backend/payments/paypal';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { createAdminNotification, writeAuditLog } from '@/backend/services/audit';
import { sendOrderConfirmedEmail } from '@/backend/email/client';
import { submitOrderToCJ } from '@/backend/services/fulfillment';
import { formatMoney } from '@/lib/currency';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const isValid = await verifyPayPalWebhookSignature({
    headers: request.headers,
    rawBody,
  });

  if (!isValid) {
    return NextResponse.json({ error: 'Invalid PayPal webhook signature' }, { status: 400 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  const eventId = String(payload.id || '');
  const eventType = String(payload.event_type || 'unknown');

  const { error: dupErr } = await admin.from('webhook_events').insert({
    provider: 'paypal',
    event_id: eventId,
    event_type: eventType,
    payload,
  });

  if (dupErr) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  try {
    const resource = (payload.resource || {}) as {
      id?: string;
      custom_id?: string;
      supplementary_data?: { related_ids?: { order_id?: string } };
      seller_receivable_breakdown?: { paypal_fee?: { value?: string } };
    };

    if (eventType === 'PAYMENT.CAPTURE.COMPLETED') {
      const ppOrderId = resource.supplementary_data?.related_ids?.order_id;
      const captureId = resource.id;

      const { data: paymentRow } = await admin
        .from('payments')
        .select('id, order_id, status')
        .eq('provider', 'paypal')
        .eq('provider_order_id', ppOrderId || '')
        .maybeSingle();

      if (paymentRow && paymentRow.status !== 'paid') {
        const feeVal = resource.seller_receivable_breakdown?.paypal_fee?.value
          ? Number(resource.seller_receivable_breakdown.paypal_fee.value)
          : undefined;

        await admin
          .from('payments')
          .update({
            provider_payment_id: captureId || null,
            status: 'paid',
            verified_via_webhook: true,
            ...(typeof feeVal === 'number' ? { gateway_fee: feeVal } : {}),
            raw_metadata: payload,
          })
          .eq('id', paymentRow.id);

        const { data: order } = await admin
          .from('orders')
          .update({
            payment_status: 'paid',
            order_status: 'payment_confirmed',
            fulfillment_status: 'pending_approval',
            ...(typeof feeVal === 'number' ? { payment_gateway_fee: feeVal } : {}),
          })
          .eq('id', paymentRow.order_id)
          .select()
          .single();

        if (order) {
          await writeAuditLog({
            actorEmail: 'webhook:paypal',
            action: 'payment_confirmed',
            entityType: 'order',
            entityId: order.id,
            details: { captureId, ppOrderId },
          });

          await createAdminNotification({
            type: 'order_paid',
            title: `Payment Confirmed: ${order.order_number}`,
            message: `${formatMoney(order.settlement_total, order.settlement_currency)} verified via PayPal webhook.`,
            metadata: { orderId: order.id },
          });

          await sendOrderConfirmedEmail({
            to: order.customer_email,
            customerName: order.customer_name,
            orderNumber: order.order_number,
            displayTotal: formatMoney(order.display_total, order.display_currency),
          });

          if (process.env.CJ_FULFILLMENT_MODE === 'auto') {
            await submitOrderToCJ({ orderId: order.id, actorEmail: 'system:auto-fulfill' });
          }
        }
      }
    } else if (eventType === 'PAYMENT.CAPTURE.DENIED' || eventType === 'PAYMENT.CAPTURE.DECLINED') {
      const ppOrderId = resource.supplementary_data?.related_ids?.order_id;
      if (ppOrderId) {
        const { data: paymentRow } = await admin
          .from('payments')
          .select('id, order_id, status')
          .eq('provider', 'paypal')
          .eq('provider_order_id', ppOrderId)
          .maybeSingle();

        if (paymentRow && paymentRow.status !== 'paid') {
          await admin
            .from('payments')
            .update({ status: 'failed', verified_via_webhook: true, failure_reason: eventType })
            .eq('id', paymentRow.id);
          await admin
            .from('orders')
            .update({ payment_status: 'failed' })
            .eq('id', paymentRow.order_id);
        }
      }
    }

    await admin
      .from('webhook_events')
      .update({ processed: true, processed_at: new Date().toISOString() })
      .eq('provider', 'paypal')
      .eq('event_id', eventId);

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'PayPal webhook error';
    await admin
      .from('webhook_events')
      .update({ processing_error: msg })
      .eq('provider', 'paypal')
      .eq('event_id', eventId);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
