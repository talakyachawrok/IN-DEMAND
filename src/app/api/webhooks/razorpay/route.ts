import { NextRequest, NextResponse } from 'next/server';
import { verifyRazorpayWebhookSignature } from '@/backend/payments/razorpay';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { createAdminNotification, writeAuditLog } from '@/backend/services/audit';
import { sendOrderConfirmedEmail } from '@/backend/email/client';
import { submitOrderToCJ } from '@/backend/services/fulfillment';
import { formatMoney } from '@/lib/currency';

export const dynamic = 'force-dynamic';

/**
 * Signed Razorpay Webhook Handler
 * - Verifies HMAC-SHA256 X-Razorpay-Signature against raw body
 * - Enforces webhook idempotency via webhook_events unique(provider, event_id)
 * - Only marks payment "paid" from verified webhook events
 * - Triggers CJ fulfillment ONLY if fulfillment mode === 'auto'
 */
export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get('x-razorpay-signature');

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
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

  const eventType = String(payload.event || 'unknown');
  const eventId =
    request.headers.get('x-razorpay-event-id') ||
    `${eventType}:${(payload as { created_at?: number }).created_at || Date.now()}`;

  // Idempotency guard
  const { error: dupErr } = await admin.from('webhook_events').insert({
    provider: 'razorpay',
    event_id: eventId,
    event_type: eventType,
    payload,
  });

  if (dupErr) {
    // Already received / processed
    return NextResponse.json({ ok: true, duplicate: true });
  }

  try {
    const paymentEntity = (
      (payload.payload as Record<string, unknown>)?.payment as Record<string, unknown>
    )?.entity as
      | {
          id?: string;
          order_id?: string;
          amount?: number;
          fee?: number;
          method?: string;
          error_description?: string;
          notes?: { order_id?: string; order_number?: string };
        }
      | undefined;

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const providerOrderId = paymentEntity?.order_id;
      const providerPaymentId = paymentEntity?.id;
      if (providerOrderId) {
        const { data: paymentRow } = await admin
          .from('payments')
          .select('id, order_id, status')
          .eq('provider', 'razorpay')
          .eq('provider_order_id', providerOrderId)
          .maybeSingle();

        if (paymentRow && paymentRow.status !== 'paid') {
          const actualFee =
            typeof paymentEntity?.fee === 'number' ? paymentEntity.fee / 100 : undefined;

          await admin
            .from('payments')
            .update({
              provider_payment_id: providerPaymentId || null,
              status: 'paid',
              verified_via_webhook: true,
              payment_method: paymentEntity?.method || null,
              ...(typeof actualFee === 'number' ? { gateway_fee: actualFee } : {}),
              raw_metadata: payload,
            })
            .eq('id', paymentRow.id);

          const { data: order } = await admin
            .from('orders')
            .update({
              payment_status: 'paid',
              order_status: 'payment_confirmed',
              fulfillment_status: 'pending_approval',
              ...(typeof actualFee === 'number' ? { payment_gateway_fee: actualFee } : {}),
            })
            .eq('id', paymentRow.order_id)
            .select()
            .single();

          if (order) {
            await writeAuditLog({
              actorEmail: 'webhook:razorpay',
              action: 'payment_confirmed',
              entityType: 'order',
              entityId: order.id,
              details: { providerPaymentId, providerOrderId },
            });

            await createAdminNotification({
              type: 'order_paid',
              title: `Payment Confirmed: ${order.order_number}`,
              message: `${formatMoney(order.settlement_total, order.settlement_currency)} verified via Razorpay webhook.`,
              metadata: { orderId: order.id },
            });

            await sendOrderConfirmedEmail({
              to: order.customer_email,
              customerName: order.customer_name,
              orderNumber: order.order_number,
              displayTotal: formatMoney(order.display_total, order.display_currency),
            });

            // Auto-fulfill ONLY if explicitly configured
            if (process.env.CJ_FULFILLMENT_MODE === 'auto') {
              await submitOrderToCJ({ orderId: order.id, actorEmail: 'system:auto-fulfill' });
            }
          }
        }
      }
    } else if (eventType === 'payment.failed') {
      const providerOrderId = paymentEntity?.order_id;
      if (providerOrderId) {
        const { data: paymentRow } = await admin
          .from('payments')
          .select('id, order_id, status')
          .eq('provider', 'razorpay')
          .eq('provider_order_id', providerOrderId)
          .maybeSingle();

        if (paymentRow && paymentRow.status !== 'paid') {
          await admin
            .from('payments')
            .update({
              status: 'failed',
              failure_reason: paymentEntity?.error_description || 'Payment failed',
              verified_via_webhook: true,
              raw_metadata: payload,
            })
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
      .eq('provider', 'razorpay')
      .eq('event_id', eventId);

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Webhook processing error';
    await admin
      .from('webhook_events')
      .update({ processing_error: msg })
      .eq('provider', 'razorpay')
      .eq('event_id', eventId);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
