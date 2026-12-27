import { NextRequest, NextResponse } from 'next/server';
import { capturePayPalOrder } from '@/backend/payments/paypal';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { sendOrderConfirmedEmail } from '@/backend/email/client';
import { formatMoney } from '@/lib/currency';
import { submitOrderToCJ } from '@/backend/services/fulfillment';

/**
 * Server-side PayPal capture verification.
 * Calls PayPal directly from our server — never trusts frontend redirect params alone.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const paypalOrderId = typeof body?.paypalOrderId === 'string' ? body.paypalOrderId : '';
  if (!paypalOrderId) {
    return NextResponse.json({ error: 'Missing paypalOrderId' }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  const { data: paymentRow } = await admin
    .from('payments')
    .select('*, order:orders(*)')
    .eq('provider', 'paypal')
    .eq('provider_order_id', paypalOrderId)
    .maybeSingle();

  if (!paymentRow) {
    return NextResponse.json({ error: 'Payment record not found' }, { status: 404 });
  }

  if (paymentRow.status === 'paid') {
    return NextResponse.json({
      ok: true,
      alreadyPaid: true,
      orderNumber: paymentRow.order?.order_number,
    });
  }

  try {
    const captureData = await capturePayPalOrder(paypalOrderId);
    const status = captureData.status;
    const capture = captureData.purchase_units?.[0]?.payments?.captures?.[0];

    if (status === 'COMPLETED' && capture?.status === 'COMPLETED') {
      const feeVal = capture.seller_receivable_breakdown?.paypal_fee?.value
        ? Number(capture.seller_receivable_breakdown.paypal_fee.value)
        : undefined;

      await admin
        .from('payments')
        .update({
          provider_payment_id: capture.id,
          status: 'paid',
          ...(typeof feeVal === 'number' ? { gateway_fee: feeVal } : {}),
          raw_metadata: captureData,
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

      return NextResponse.json({
        ok: true,
        orderNumber: order?.order_number,
      });
    }

    return NextResponse.json({ error: `PayPal capture status: ${status}` }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Capture failed' },
      { status: 502 }
    );
  }
}
