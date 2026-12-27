import { Router, Request, Response } from 'express';
import { checkoutCreateSchema } from '../security/validation';
import { checkRateLimit } from '../security/rate-limit';
import { createAdminSupabaseClient } from '../supabase/admin';
import { resolveUserFromRequest } from '../security/auth';
import { generateOrderNumber } from '../lib/utils';
import { convertFromUSD, formatMoney, getLiveExchangeRates } from '../lib/currency';
import {
  createRazorpayOrder,
  estimateRazorpayFee,
  getRazorpaySettlementCurrency,
} from '../payments/razorpay';
import {
  capturePayPalOrder,
  createPayPalOrder,
  estimatePayPalFee,
  getPayPalSettlementCurrency,
} from '../payments/paypal';
import { isPayPalConfigured, isRazorpayConfigured } from '../config/env';
import { sendOrderConfirmedEmail } from '../email/client';
import { submitOrderToCJ } from '../services/fulfillment';
import { CurrencyCode } from '../types';

export const checkoutRouter = Router();

checkoutRouter.post('/create', async (req: Request, res: Response) => {
  const rl = checkRateLimit(`checkout:${req.socket.remoteAddress || 'x'}`, 10, 60_000);
  if (!rl.allowed) { res.status(429).json({ error: 'Too many checkout attempts.' }); return; }

  const parsed = checkoutCreateSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.issues[0]?.message }); return; }

  const input = parsed.data;
  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Checkout requires Supabase configuration.' }); return; }

  if (input.payment_provider === 'razorpay' && !isRazorpayConfigured()) {
    res.status(503).json({ error: 'Razorpay is awaiting API credentials and PA-CB approval.' });
    return;
  }
  if (input.payment_provider === 'paypal' && !isPayPalConfigured()) {
    res.status(503).json({ error: 'PayPal is awaiting API credentials.' });
    return;
  }

  const { data: existing } = await admin
    .from('orders')
    .select('id, order_number, payment_status, settlement_currency, settlement_total')
    .eq('idempotency_key', input.idempotency_key)
    .maybeSingle();
  if (existing) { res.json({ reused: true, orderId: existing.id, orderNumber: existing.order_number, ...existing }); return; }

  const productIds = Array.from(new Set(input.items.map((i) => i.productId)));
  const { data: dbProducts } = await admin
    .from('products')
    .select('*, images:product_images(*), variants:product_variants(*), cj_mapping:cj_product_mappings(cj_pid)')
    .in('id', productIds)
    .eq('status', 'published');

  if (!dbProducts || dbProducts.length === 0) {
    res.status(400).json({ error: 'One or more products are unavailable.' });
    return;
  }

  let subtotalUsd = 0;
  let supplierProductCostUsd = 0;
  let adAllocationUsd = 0;
  const orderItemsData: Array<Record<string, unknown>> = [];

  for (const item of input.items) {
    const product = dbProducts.find((p) => p.id === item.productId);
    if (!product) { res.status(400).json({ error: 'Product unavailable.' }); return; }
    const variants = (product.variants || []) as Array<{ id: string; title: string; sku: string | null; cj_vid: string | null; selling_price: number; cost_price: number; stock_quantity: number; image_url: string | null; is_active: boolean }>;
    const variant = item.variantId ? variants.find((v) => v.id === item.variantId && v.is_active) : variants.find((v) => v.is_active) || null;
    const unitPrice = Number(variant?.selling_price ?? product.selling_price);
    const unitCost = Number(variant?.cost_price ?? product.cost_price ?? 0);
    const lineTotal = Math.round(unitPrice * item.quantity * 100) / 100;
    subtotalUsd += lineTotal;
    supplierProductCostUsd += unitCost * item.quantity;
    adAllocationUsd += Number(product.ad_allowance || 0) * item.quantity;
    orderItemsData.push({
      product_id: product.id,
      variant_id: variant?.id || null,
      product_title: product.title,
      variant_title: variant?.title || null,
      sku: variant?.sku || product.sku || null,
      cj_vid: variant?.cj_vid || null,
      quantity: item.quantity,
      unit_price: unitPrice,
      unit_cost: unitCost,
      total_price: lineTotal,
    });
  }

  const shippingUsd = subtotalUsd >= 75 ? 0 : 6.95;
  const totalUsd = Math.round((subtotalUsd + shippingUsd) * 100) / 100;
  const fx = await getLiveExchangeRates();
  const displayCurrency = input.display_currency as CurrencyCode;
  const displayTotal = convertFromUSD(totalUsd, displayCurrency, fx.rates);
  const settlementCurrency = (
    input.payment_provider === 'razorpay' ? getRazorpaySettlementCurrency() : getPayPalSettlementCurrency()
  ) as CurrencyCode;
  const settlementTotal = convertFromUSD(totalUsd, settlementCurrency, fx.rates);
  const estFeeUsd = input.payment_provider === 'razorpay' ? estimateRazorpayFee(totalUsd) : estimatePayPalFee(totalUsd);
  const user = await resolveUserFromRequest(req);
  const orderNumber = generateOrderNumber();

  const { data: order, error: insertErr } = await admin
    .from('orders')
    .insert({
      order_number: orderNumber,
      user_id: user?.userId || null,
      customer_email: input.customer_email.toLowerCase(),
      customer_name: input.customer_name,
      customer_phone: input.customer_phone || input.shipping_address.phone,
      shipping_address: input.shipping_address,
      shipping_country_code: input.shipping_address.country_code,
      shipping_method: 'Standard International Shipping',
      base_currency: 'USD',
      subtotal: Math.round(subtotalUsd * 100) / 100,
      shipping_cost: shippingUsd,
      tax_amount: 0,
      discount_amount: 0,
      total_amount: totalUsd,
      display_currency: displayCurrency,
      display_exchange_rate: fx.rates[displayCurrency] || 1,
      display_total: displayTotal,
      settlement_currency: settlementCurrency,
      settlement_total: settlementTotal,
      supplier_product_cost: Math.round(supplierProductCostUsd * 100) / 100,
      supplier_shipping_cost: shippingUsd,
      payment_gateway_fee: estFeeUsd,
      ad_spend_allocation: Math.round(adAllocationUsd * 100) / 100,
      estimated_net_profit: Math.round((totalUsd - supplierProductCostUsd - shippingUsd - estFeeUsd - adAllocationUsd) * 100) / 100,
      order_status: 'payment_pending',
      payment_status: 'pending',
      fulfillment_status: 'unfulfilled',
      idempotency_key: input.idempotency_key,
    })
    .select()
    .single();

  if (insertErr || !order) { res.status(500).json({ error: 'Could not create order.' }); return; }
  await admin.from('order_items').insert(orderItemsData.map((it) => ({ ...it, order_id: order.id })));

  try {
    const frontendUrl = process.env.FRONTEND_URL?.split(',')[0]?.trim() || 'http://localhost:3000';
    if (input.payment_provider === 'razorpay') {
      const rzp = await createRazorpayOrder({ amount: settlementTotal, currency: settlementCurrency, receipt: orderNumber });
      await admin.from('payments').insert({
        order_id: order.id, provider: 'razorpay', provider_order_id: rzp.id, status: 'pending',
        amount: settlementTotal, currency: settlementCurrency, base_amount: totalUsd, gateway_fee: estFeeUsd,
        idempotency_key: `pay:${input.idempotency_key}`,
      });
      res.json({ provider: 'razorpay', orderId: order.id, orderNumber, razorpayOrderId: rzp.id, settlementCurrency, settlementTotal });
      return;
    }

    const pp = await createPayPalOrder({
      amount: settlementTotal,
      currency: settlementCurrency,
      orderNumber,
      idempotencyKey: `pp:${input.idempotency_key}`,
      returnUrl: `${frontendUrl}/order-success?order=${encodeURIComponent(orderNumber)}&provider=paypal`,
      cancelUrl: `${frontendUrl}/checkout?cancelled=true`,
    });
    await admin.from('payments').insert({
      order_id: order.id, provider: 'paypal', provider_order_id: pp.id, status: 'pending',
      amount: settlementTotal, currency: settlementCurrency, base_amount: totalUsd, gateway_fee: estFeeUsd,
      idempotency_key: `pay:${input.idempotency_key}`,
    });
    res.json({ provider: 'paypal', orderId: order.id, orderNumber, paypalOrderId: pp.id, approveUrl: pp.approveUrl });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'Payment initialization failed' });
  }
});

checkoutRouter.post('/paypal/capture', async (req: Request, res: Response) => {
  const paypalOrderId = typeof req.body?.paypalOrderId === 'string' ? req.body.paypalOrderId : '';
  if (!paypalOrderId) { res.status(400).json({ error: 'Missing paypalOrderId' }); return; }
  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Database unavailable' }); return; }

  const { data: paymentRow } = await admin.from('payments').select('*, order:orders(*)').eq('provider', 'paypal').eq('provider_order_id', paypalOrderId).maybeSingle();
  if (!paymentRow) { res.status(404).json({ error: 'Payment not found' }); return; }
  if (paymentRow.status === 'paid') { res.json({ ok: true, alreadyPaid: true, orderNumber: paymentRow.order?.order_number }); return; }

  try {
    const captureData = await capturePayPalOrder(paypalOrderId);
    const capture = captureData.purchase_units?.[0]?.payments?.captures?.[0];
    if (captureData.status === 'COMPLETED' && capture?.status === 'COMPLETED') {
      await admin.from('payments').update({ provider_payment_id: capture.id, status: 'paid', raw_metadata: captureData }).eq('id', paymentRow.id);
      const { data: order } = await admin.from('orders').update({ payment_status: 'paid', order_status: 'payment_confirmed', fulfillment_status: 'pending_approval' }).eq('id', paymentRow.order_id).select().single();
      if (order) {
        await sendOrderConfirmedEmail({ to: order.customer_email, customerName: order.customer_name, orderNumber: order.order_number, displayTotal: formatMoney(order.display_total, order.display_currency) });
        if (process.env.CJ_FULFILLMENT_MODE === 'auto') await submitOrderToCJ({ orderId: order.id, actorEmail: 'system:auto-fulfill' });
      }
      res.json({ ok: true, orderNumber: order?.order_number });
      return;
    }
    res.status(400).json({ error: `PayPal status: ${captureData.status}` });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'Capture failed' });
  }
});
