import { NextRequest, NextResponse } from 'next/server';
import { checkoutCreateSchema } from '@/backend/security/validation';
import { checkRateLimit, getClientIp } from '@/backend/security/rate-limit';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { getCurrentUser } from '@/backend/security/auth';
import { generateOrderNumber } from '@/lib/utils';
import { convertFromUSD, getLiveExchangeRates } from '@/lib/currency';
import {
  createRazorpayOrder,
  estimateRazorpayFee,
  getRazorpaySettlementCurrency,
} from '@/backend/payments/razorpay';
import {
  createPayPalOrder,
  estimatePayPalFee,
  getPayPalSettlementCurrency,
} from '@/backend/payments/paypal';
import { isPayPalConfigured, isRazorpayConfigured } from '@/backend/config/env';
import { CurrencyCode } from '@/types';

/**
 * Server-side Checkout Order Creation
 *
 * Security guarantees:
 * - Re-computes ALL prices from authoritative Supabase DB (never trusts client amounts!)
 * - Enforces idempotency_key to prevent duplicate orders & payments
 * - Explicitly separates display_currency vs settlement_currency
 * - Never marks an order as paid — waits for verified provider webhook or server-side capture
 */
export async function POST(request: NextRequest) {
  const rl = checkRateLimit(`checkout:${getClientIp(request)}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many checkout attempts. Please wait a moment.' },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = checkoutCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid checkout information.' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      {
        error:
          'Checkout cannot process orders because Supabase is not configured. Please connect Supabase credentials in environment variables.',
      },
      { status: 503 }
    );
  }

  // Check payment gateway availability honestly
  if (input.payment_provider === 'razorpay' && !isRazorpayConfigured()) {
    return NextResponse.json(
      {
        error:
          'Razorpay is awaiting API credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) and international PA-CB approval.',
      },
      { status: 503 }
    );
  }
  if (input.payment_provider === 'paypal' && !isPayPalConfigured()) {
    return NextResponse.json(
      {
        error:
          'PayPal is awaiting API credentials (PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET).',
      },
      { status: 503 }
    );
  }

  // Idempotency check
  const { data: existingOrder } = await admin
    .from('orders')
    .select('id, order_number, payment_status, settlement_currency, settlement_total, display_currency, display_total')
    .eq('idempotency_key', input.idempotency_key)
    .maybeSingle();

  if (existingOrder) {
    return NextResponse.json({
      reused: true,
      orderId: existingOrder.id,
      orderNumber: existingOrder.order_number,
      paymentStatus: existingOrder.payment_status,
      settlementCurrency: existingOrder.settlement_currency,
      settlementTotal: existingOrder.settlement_total,
    });
  }

  // Fetch authoritative products & variants from DB
  const productIds = Array.from(new Set(input.items.map((i) => i.productId)));
  const { data: dbProducts, error: prodErr } = await admin
    .from('products')
    .select('*, images:product_images(*), variants:product_variants(*), cj_mapping:cj_product_mappings(cj_pid)')
    .in('id', productIds)
    .eq('status', 'published');

  if (prodErr || !dbProducts || dbProducts.length === 0) {
    return NextResponse.json(
      { error: 'One or more products are unavailable or unpublished.' },
      { status: 400 }
    );
  }

  let subtotalUsd = 0;
  let supplierProductCostUsd = 0;
  let adAllocationUsd = 0;

  const orderItemsData: Array<{
    product_id: string;
    variant_id: string | null;
    product_title: string;
    variant_title: string | null;
    sku: string | null;
    cj_pid: string | null;
    cj_vid: string | null;
    image_url: string | null;
    quantity: number;
    unit_price: number;
    unit_cost: number;
    total_price: number;
  }> = [];

  for (const item of input.items) {
    const product = dbProducts.find((p) => p.id === item.productId);
    if (!product) {
      return NextResponse.json(
        { error: 'A product in your cart is no longer available.' },
        { status: 400 }
      );
    }

    const variants = (product.variants || []) as Array<{
      id: string;
      title: string;
      sku: string | null;
      cj_vid: string | null;
      selling_price: number;
      cost_price: number;
      stock_quantity: number;
      image_url: string | null;
      is_active: boolean;
    }>;

    const variant = item.variantId
      ? variants.find((v) => v.id === item.variantId && v.is_active)
      : variants.find((v) => v.is_active) || null;

    if (item.variantId && !variant) {
      return NextResponse.json(
        { error: `Selected variant for "${product.title}" is unavailable.` },
        { status: 400 }
      );
    }

    if (variant && variant.stock_quantity >= 0 && variants.length > 0 && variant.stock_quantity < item.quantity) {
      return NextResponse.json(
        { error: `Insufficient stock for "${product.title}" (${variant.title}).` },
        { status: 409 }
      );
    }

    const unitPrice = Number(variant?.selling_price ?? product.selling_price);
    const unitCost = Number(variant?.cost_price ?? product.cost_price ?? 0);
    const lineTotal = Math.round(unitPrice * item.quantity * 100) / 100;
    const primaryImage =
      variant?.image_url ||
      (product.images || []).find((img: { is_primary: boolean }) => img.is_primary)?.url ||
      product.images?.[0]?.url ||
      null;

    const cjPid = Array.isArray(product.cj_mapping)
      ? product.cj_mapping[0]?.cj_pid || null
      : product.cj_mapping?.cj_pid || null;

    subtotalUsd += lineTotal;
    supplierProductCostUsd += unitCost * item.quantity;
    adAllocationUsd += Number(product.ad_allowance || 0) * item.quantity;

    orderItemsData.push({
      product_id: product.id,
      variant_id: variant?.id || null,
      product_title: product.title,
      variant_title: variant?.title || null,
      sku: variant?.sku || product.sku || null,
      cj_pid: cjPid,
      cj_vid: variant?.cj_vid || null,
      image_url: primaryImage,
      quantity: item.quantity,
      unit_price: unitPrice,
      unit_cost: unitCost,
      total_price: lineTotal,
    });
  }

  subtotalUsd = Math.round(subtotalUsd * 100) / 100;

  // Validate coupon server-side if provided
  let discountUsd = 0;
  let appliedCouponId: string | null = null;
  let appliedCouponCode: string | null = null;
  if (input.coupon_code) {
    const code = input.coupon_code.trim().toUpperCase();
    const { data: coupon } = await admin
      .from('coupons')
      .select('*')
      .eq('code', code)
      .eq('is_active', true)
      .maybeSingle();

    if (
      coupon &&
      (!coupon.expires_at || new Date(coupon.expires_at).getTime() >= Date.now()) &&
      (!coupon.usage_limit || coupon.usage_count < coupon.usage_limit) &&
      subtotalUsd >= Number(coupon.min_order_value || 0)
    ) {
      discountUsd =
        coupon.discount_type === 'percentage'
          ? (subtotalUsd * Number(coupon.discount_value)) / 100
          : Number(coupon.discount_value);
      if (coupon.max_discount_amount) {
        discountUsd = Math.min(discountUsd, Number(coupon.max_discount_amount));
      }
      discountUsd = Math.round(Math.min(discountUsd, subtotalUsd) * 100) / 100;
      appliedCouponId = coupon.id;
      appliedCouponCode = coupon.code;
    }
  }

  // Shipping & tax config from store_settings
  const { data: settingsRows } = await admin
    .from('store_settings')
    .select('key, value')
    .in('key', ['shipping', 'tax_compliance']);

  const settingsMap = new Map<string, Record<string, unknown>>();
  for (const r of settingsRows || []) {
    settingsMap.set(r.key, r.value as Record<string, unknown>);
  }

  const shippingCfg = settingsMap.get('shipping') || {};
  const freeThreshold = Number(shippingCfg.free_shipping_threshold_usd ?? 75);
  const flatRate = Number(shippingCfg.default_flat_rate_usd ?? 6.95);
  const shippingUsd = subtotalUsd - discountUsd >= freeThreshold ? 0 : flatRate;

  const taxCfg = settingsMap.get('tax_compliance') || {};
  const taxEnabled = Boolean(taxCfg.tax_enabled);
  const countryRules = (taxCfg.country_rules || {}) as Record<string, number>;
  const taxRatePercent = taxEnabled
    ? Number(countryRules[input.shipping_address.country_code] ?? taxCfg.default_tax_rate_percent ?? 0)
    : 0;
  const taxableBase = Math.max(0, subtotalUsd - discountUsd);
  const taxUsd = Math.round(((taxableBase * taxRatePercent) / 100) * 100) / 100;

  const totalUsd = Math.round((taxableBase + shippingUsd + taxUsd) * 100) / 100;

  // Currency conversion snapshot
  const fx = await getLiveExchangeRates();
  const displayCurrency = input.display_currency as CurrencyCode;
  const displayRate = fx.rates[displayCurrency] || 1;
  const displayTotal = convertFromUSD(totalUsd, displayCurrency, fx.rates);

  const settlementCurrency = (
    input.payment_provider === 'razorpay'
      ? getRazorpaySettlementCurrency()
      : getPayPalSettlementCurrency()
  ) as CurrencyCode;
  const settlementTotal = convertFromUSD(totalUsd, settlementCurrency, fx.rates);

  const estFeeUsd =
    input.payment_provider === 'razorpay'
      ? estimateRazorpayFee(totalUsd)
      : estimatePayPalFee(totalUsd);

  const estNetProfitUsd =
    Math.round(
      (totalUsd - supplierProductCostUsd - shippingUsd - estFeeUsd - adAllocationUsd) * 100
    ) / 100;

  const user = await getCurrentUser();
  const orderNumber = generateOrderNumber();

  // Persist order in pending state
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
      shipping_method: input.shipping_method || 'Standard International Shipping',
      base_currency: 'USD',
      subtotal: subtotalUsd,
      shipping_cost: shippingUsd,
      tax_amount: taxUsd,
      discount_amount: discountUsd,
      total_amount: totalUsd,
      display_currency: displayCurrency,
      display_exchange_rate: displayRate,
      display_total: displayTotal,
      settlement_currency: settlementCurrency,
      settlement_total: settlementTotal,
      supplier_product_cost: Math.round(supplierProductCostUsd * 100) / 100,
      supplier_shipping_cost: shippingUsd,
      payment_gateway_fee: estFeeUsd,
      ad_spend_allocation: Math.round(adAllocationUsd * 100) / 100,
      estimated_net_profit: estNetProfitUsd,
      coupon_code: appliedCouponCode,
      order_status: 'payment_pending',
      payment_status: 'pending',
      fulfillment_status: 'unfulfilled',
      idempotency_key: input.idempotency_key,
      customer_notes: input.customer_notes || null,
      invoice_number: `${String(taxCfg.invoice_prefix || 'IND')}-${orderNumber}`,
      tax_metadata: { tax_enabled: taxEnabled, tax_rate_percent: taxRatePercent },
    })
    .select()
    .single();

  if (insertErr || !order) {
    return NextResponse.json({ error: 'Could not create order record.' }, { status: 500 });
  }

  await admin.from('order_items').insert(
    orderItemsData.map((item) => ({ ...item, order_id: order.id }))
  );

  if (appliedCouponId) {
    await admin.from('coupon_usage').insert({
      coupon_id: appliedCouponId,
      order_id: order.id,
      user_id: user?.userId || null,
      customer_email: input.customer_email.toLowerCase(),
      discount_applied: discountUsd,
    });
  }

  // Create provider payment session
  try {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

    if (input.payment_provider === 'razorpay') {
      const rzpOrder = await createRazorpayOrder({
        amount: settlementTotal,
        currency: settlementCurrency,
        receipt: orderNumber,
        notes: { order_id: order.id, order_number: orderNumber },
      });

      await admin.from('payments').insert({
        order_id: order.id,
        provider: 'razorpay',
        provider_order_id: rzpOrder.id,
        status: 'pending',
        amount: settlementTotal,
        currency: settlementCurrency,
        base_amount: totalUsd,
        base_currency: 'USD',
        gateway_fee: estFeeUsd,
        idempotency_key: `pay:${input.idempotency_key}`,
      });

      return NextResponse.json({
        provider: 'razorpay',
        orderId: order.id,
        orderNumber,
        razorpayOrderId: rzpOrder.id,
        razorpayKeyId: process.env.RAZORPAY_KEY_ID,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        settlementCurrency,
        settlementTotal,
        displayCurrency,
        displayTotal,
      });
    }

    // PayPal
    const ppOrder = await createPayPalOrder({
      amount: settlementTotal,
      currency: settlementCurrency,
      orderNumber,
      idempotencyKey: `pp:${input.idempotency_key}`,
      returnUrl: `${siteUrl}/order-success?order=${encodeURIComponent(orderNumber)}&provider=paypal`,
      cancelUrl: `${siteUrl}/checkout?cancelled=true`,
    });

    await admin.from('payments').insert({
      order_id: order.id,
      provider: 'paypal',
      provider_order_id: ppOrder.id,
      status: 'pending',
      amount: settlementTotal,
      currency: settlementCurrency,
      base_amount: totalUsd,
      base_currency: 'USD',
      gateway_fee: estFeeUsd,
      idempotency_key: `pay:${input.idempotency_key}`,
    });

    return NextResponse.json({
      provider: 'paypal',
      orderId: order.id,
      orderNumber,
      paypalOrderId: ppOrder.id,
      approveUrl: ppOrder.approveUrl,
      settlementCurrency,
      settlementTotal,
      displayCurrency,
      displayTotal,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Payment provider initialization failed';
    await admin
      .from('orders')
      .update({ payment_status: 'failed', order_status: 'cancelled', notes: msg })
      .eq('id', order.id);
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
