import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { refundSchema } from '@/backend/security/validation';
import { refundRazorpayPayment } from '@/backend/payments/razorpay';
import { refundPayPalCapture } from '@/backend/payments/paypal';
import { writeAuditLog } from '@/backend/services/audit';
import { sendRefundEmail } from '@/backend/email/client';
import { formatMoney } from '@/lib/currency';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ refunds: [], configured: false });
  const { data } = await admin.from('refunds').select('*, order:orders(order_number, customer_email, customer_name)').order('created_at', { ascending: false }).limit(100);
  return NextResponse.json({ refunds: data || [], configured: true });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const body = await request.json().catch(() => null);
  const parsed = refundSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });

  const { order_id, amount, reason } = parsed.data;
  const { data: payment } = await admin
    .from('payments')
    .select('*, order:orders(*)')
    .eq('order_id', order_id)
    .eq('status', 'paid')
    .maybeSingle();

  if (!payment || !payment.provider_payment_id) {
    return NextResponse.json({ error: 'No captured paid transaction found for this order.' }, { status: 400 });
  }

  try {
    let providerRefundId: string | null = null;
    if (payment.provider === 'razorpay') {
      const r = await refundRazorpayPayment({ paymentId: payment.provider_payment_id, amount, notes: { reason } });
      providerRefundId = r.id;
    } else if (payment.provider === 'paypal') {
      const r = await refundPayPalCapture({ captureId: payment.provider_payment_id, amount, currency: payment.currency, note: reason });
      providerRefundId = r.id;
    }

    const { data: refundRow } = await admin.from('refunds').insert({
      order_id,
      payment_id: payment.id,
      provider: payment.provider,
      provider_refund_id: providerRefundId,
      amount,
      currency: payment.currency,
      reason,
      status: 'succeeded',
      processed_by: auth.session.userId,
    }).select().single();

    const isFull = amount >= Number(payment.amount) - 0.01;
    await admin.from('payments').update({ status: isFull ? 'refunded' : 'partially_refunded' }).eq('id', payment.id);
    await admin.from('orders').update({
      payment_status: isFull ? 'refunded' : 'partially_refunded',
      ...(isFull ? { order_status: 'refunded' } : {}),
    }).eq('id', order_id);

    await writeAuditLog({
      actorUserId: auth.session.userId,
      actorEmail: auth.session.email,
      action: 'refund_processed',
      entityType: 'refund',
      entityId: refundRow?.id,
      details: { order_id, amount, providerRefundId },
    });

    if (payment.order) {
      await sendRefundEmail({
        to: payment.order.customer_email,
        customerName: payment.order.customer_name,
        orderNumber: payment.order.order_number,
        amount: formatMoney(amount, payment.currency),
      });
    }

    return NextResponse.json({ ok: true, refund: refundRow });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Refund failed' }, { status: 502 });
  }
}
