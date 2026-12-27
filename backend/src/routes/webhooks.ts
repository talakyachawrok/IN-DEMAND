import { Router, Request, Response } from 'express';
import { verifyRazorpayWebhookSignature } from '../payments/razorpay';
import { verifyPayPalWebhookSignature } from '../payments/paypal';
import { createAdminSupabaseClient } from '../supabase/admin';
import { createAdminNotification, writeAuditLog } from '../services/audit';
import { sendOrderConfirmedEmail } from '../email/client';
import { submitOrderToCJ } from '../services/fulfillment';
import { formatMoney } from '../lib/currency';

export const webhooksRouter = Router();

// POST /api/webhooks/razorpay (receives Buffer raw body!)
webhooksRouter.post('/razorpay', async (req: Request, res: Response) => {
  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body);
  const signature = (req.headers['x-razorpay-signature'] as string) || null;

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    res.status(400).json({ error: 'Invalid webhook signature' });
    return;
  }

  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Database unavailable' }); return; }

  const payload = JSON.parse(rawBody);
  const eventType = String(payload.event || 'unknown');
  const eventId = (req.headers['x-razorpay-event-id'] as string) || `${eventType}:${payload.created_at || Date.now()}`;

  const { error: dupErr } = await admin.from('webhook_events').insert({ provider: 'razorpay', event_id: eventId, event_type: eventType, payload });
  if (dupErr) { res.json({ ok: true, duplicate: true }); return; }

  const entity = payload.payload?.payment?.entity;
  if ((eventType === 'payment.captured' || eventType === 'order.paid') && entity?.order_id) {
    const { data: p } = await admin.from('payments').select('id, order_id, status').eq('provider', 'razorpay').eq('provider_order_id', entity.order_id).maybeSingle();
    if (p && p.status !== 'paid') {
      await admin.from('payments').update({ provider_payment_id: entity.id || null, status: 'paid', verified_via_webhook: true, raw_metadata: payload }).eq('id', p.id);
      const { data: order } = await admin.from('orders').update({ payment_status: 'paid', order_status: 'payment_confirmed', fulfillment_status: 'pending_approval' }).eq('id', p.order_id).select().single();
      if (order) {
        await writeAuditLog({ actorEmail: 'webhook:razorpay', action: 'payment_confirmed', entityType: 'order', entityId: order.id });
        await createAdminNotification({ type: 'order_paid', title: `Payment Confirmed: ${order.order_number}`, message: `${formatMoney(order.settlement_total, order.settlement_currency)} via Razorpay.` });
        await sendOrderConfirmedEmail({ to: order.customer_email, customerName: order.customer_name, orderNumber: order.order_number, displayTotal: formatMoney(order.display_total, order.display_currency) });
        if (process.env.CJ_FULFILLMENT_MODE === 'auto') await submitOrderToCJ({ orderId: order.id, actorEmail: 'system:auto-fulfill' });
      }
    }
  }

  await admin.from('webhook_events').update({ processed: true, processed_at: new Date().toISOString() }).eq('provider', 'razorpay').eq('event_id', eventId);
  res.json({ ok: true });
});

// POST /api/webhooks/paypal (receives Buffer raw body!)
webhooksRouter.post('/paypal', async (req: Request, res: Response) => {
  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (typeof v === 'string') headers.set(k, v);
  }
  const valid = await verifyPayPalWebhookSignature({ headers, rawBody });
  if (!valid) { res.status(400).json({ error: 'Invalid PayPal webhook signature' }); return; }

  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Database unavailable' }); return; }

  const payload = JSON.parse(rawBody);
  const eventId = String(payload.id || '');
  const eventType = String(payload.event_type || 'unknown');

  const { error: dupErr } = await admin.from('webhook_events').insert({ provider: 'paypal', event_id: eventId, event_type: eventType, payload });
  if (dupErr) { res.json({ ok: true, duplicate: true }); return; }

  if (eventType === 'PAYMENT.CAPTURE.COMPLETED') {
    const ppOrderId = payload.resource?.supplementary_data?.related_ids?.order_id;
    const { data: p } = await admin.from('payments').select('id, order_id, status').eq('provider', 'paypal').eq('provider_order_id', ppOrderId || '').maybeSingle();
    if (p && p.status !== 'paid') {
      await admin.from('payments').update({ provider_payment_id: payload.resource?.id || null, status: 'paid', verified_via_webhook: true, raw_metadata: payload }).eq('id', p.id);
      const { data: order } = await admin.from('orders').update({ payment_status: 'paid', order_status: 'payment_confirmed', fulfillment_status: 'pending_approval' }).eq('id', p.order_id).select().single();
      if (order) {
        await sendOrderConfirmedEmail({ to: order.customer_email, customerName: order.customer_name, orderNumber: order.order_number, displayTotal: formatMoney(order.display_total, order.display_currency) });
        if (process.env.CJ_FULFILLMENT_MODE === 'auto') await submitOrderToCJ({ orderId: order.id, actorEmail: 'system:auto-fulfill' });
      }
    }
  }

  await admin.from('webhook_events').update({ processed: true, processed_at: new Date().toISOString() }).eq('provider', 'paypal').eq('event_id', eventId);
  res.json({ ok: true });
});
