import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import {
  cjCalculateFreight,
  cjCreateOrderV2,
  isCJReady,
} from '@/backend/cj/client';
import { createAdminNotification, writeAuditLog } from '@/backend/services/audit';
import { ShippingAddress } from '@/types';

export interface FulfillmentResult {
  success: boolean;
  cjOrderId?: string;
  shipmentOrderId?: string;
  logisticName?: string;
  error?: string;
  skippedReason?: string;
}

/**
 * Safely submit a PAID order to CJdropshipping for fulfillment.
 *
 * Safeguards:
 * 1. NEVER submits unpaid orders.
 * 2. Prevents duplicate submissions via cj_order_id uniqueness check.
 * 3. Validates every line item has a CJ variant ID (cj_vid).
 * 4. Validates complete shipping address.
 * 5. Calculates live freight option when logisticName is not pre-selected.
 * 6. Records errors explicitly — never silently marks an order fulfilled.
 */
export async function submitOrderToCJ(params: {
  orderId: string;
  logisticName?: string;
  actorUserId?: string;
  actorEmail?: string;
  forceRetry?: boolean;
}): Promise<FulfillmentResult> {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return { success: false, error: 'Supabase service role client is not configured.' };
  }

  if (!isCJReady()) {
    return {
      success: false,
      error: 'CJdropshipping API key (CJ_API_KEY) is not configured.',
    };
  }

  const { data: order, error: orderErr } = await admin
    .from('orders')
    .select('*, items:order_items(*)')
    .eq('id', params.orderId)
    .single();

  if (orderErr || !order) {
    return { success: false, error: 'Order not found.' };
  }

  // Safeguard 1: strictly paid orders only
  if (order.payment_status !== 'paid') {
    return {
      success: false,
      error: `Refusing to fulfill: payment status is "${order.payment_status}". Only paid orders may be submitted to CJdropshipping.`,
    };
  }

  // Safeguard 2: duplicate order protection
  if (order.cj_order_id && !params.forceRetry) {
    return {
      success: false,
      skippedReason: `Order already submitted to CJ (CJ Order ID: ${order.cj_order_id}).`,
      cjOrderId: order.cj_order_id,
    };
  }

  // Safeguard 3: validate CJ variant mappings
  const items = (order.items || []) as Array<{
    id: string;
    cj_vid: string | null;
    quantity: number;
    product_title: string;
  }>;

  if (items.length === 0) {
    return { success: false, error: 'Order has no line items.' };
  }

  const unmapped = items.filter((it) => !it.cj_vid);
  if (unmapped.length > 0) {
    const names = unmapped.map((i) => i.product_title).join(', ');
    const msg = `Cannot auto-fulfill: missing CJ Variant ID (cj_vid) for: ${names}`;
    await admin
      .from('orders')
      .update({
        fulfillment_status: 'failed',
        cj_error_message: msg,
        fulfillment_attempts: (order.fulfillment_attempts || 0) + 1,
        fulfillment_last_attempt_at: new Date().toISOString(),
      })
      .eq('id', order.id);
    return { success: false, error: msg };
  }

  // Safeguard 4: validate address
  const addr = order.shipping_address as ShippingAddress;
  if (
    !addr?.recipient_name ||
    !addr?.address_line1 ||
    !addr?.city ||
    !addr?.postal_code ||
    !addr?.country_code
  ) {
    return {
      success: false,
      error: 'Incomplete customer shipping address. Cannot submit to CJ.',
    };
  }

  // Mark submitting
  await admin
    .from('orders')
    .update({
      fulfillment_status: 'submitting',
      fulfillment_attempts: (order.fulfillment_attempts || 0) + 1,
      fulfillment_last_attempt_at: new Date().toISOString(),
      cj_error_message: null,
    })
    .eq('id', order.id);

  try {
    // Resolve shipping method via CJ live freightCalculate if not explicitly passed
    let logisticName = params.logisticName || order.cj_logistic_name || order.shipping_method;
    let supplierShippingCost = Number(order.supplier_shipping_cost || 0);

    if (!logisticName || logisticName === 'Standard International Shipping') {
      const options = await cjCalculateFreight({
        endCountryCode: addr.country_code,
        zip: addr.postal_code,
        products: items.map((it) => ({
          vid: it.cj_vid as string,
          quantity: it.quantity,
        })),
      });
      if (!options || options.length === 0) {
        throw new Error(
          `No CJ shipping options available to ${addr.country_code} for these variants.`
        );
      }
      // Choose lowest-cost available carrier option by default
      const sorted = [...options].sort((a, b) => a.logisticPrice - b.logisticPrice);
      logisticName = sorted[0].logisticName;
      supplierShippingCost = Number(sorted[0].logisticPrice || 0);
    }

    const cjResult = await cjCreateOrderV2({
      orderNumber: order.order_number,
      shippingZip: addr.postal_code,
      shippingCountryCode: addr.country_code,
      shippingCountry: addr.country_name || addr.country_code,
      shippingProvince: addr.state_province || addr.city,
      shippingCity: addr.city,
      shippingAddress: addr.address_line1,
      shippingAddress2: addr.address_line2 || '',
      shippingPhone: addr.phone || order.customer_phone || '',
      shippingCustomerName: addr.recipient_name,
      email: order.customer_email,
      logisticName,
      products: items.map((it) => ({
        vid: it.cj_vid as string,
        quantity: it.quantity,
        storeLineItemId: it.id,
      })),
    });

    const cjOrderId = cjResult.orderId;
    const shipmentOrderId = cjResult.shipmentOrderId || null;

    await admin
      .from('orders')
      .update({
        cj_order_id: cjOrderId,
        cj_shipment_order_id: shipmentOrderId,
        cj_logistic_name: cjResult.logisticName || logisticName,
        cj_order_status: 'CREATED',
        supplier_shipping_cost: supplierShippingCost,
        order_status: 'submitted_to_cj',
        fulfillment_status: 'submitted',
        cj_error_message: null,
      })
      .eq('id', order.id);

    // Ensure shipment record exists (tracking number remains null until CJ provides one)
    await admin.from('shipments').insert({
      order_id: order.id,
      cj_order_id: cjOrderId,
      logistic_name: cjResult.logisticName || logisticName,
      status: 'pending',
    });

    await writeAuditLog({
      actorUserId: params.actorUserId || null,
      actorEmail: params.actorEmail || 'system',
      action: 'order_submitted_to_cj',
      entityType: 'order',
      entityId: order.id,
      details: { order_number: order.order_number, cj_order_id: cjOrderId, logisticName },
    });

    return {
      success: true,
      cjOrderId,
      shipmentOrderId: shipmentOrderId || undefined,
      logisticName: cjResult.logisticName || logisticName,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'CJ order submission failed';
    await admin
      .from('orders')
      .update({
        fulfillment_status: 'failed',
        cj_error_message: message,
      })
      .eq('id', order.id);

    await createAdminNotification({
      type: 'fulfillment_error',
      title: `CJ Fulfillment Failed: ${order.order_number}`,
      message,
      metadata: { orderId: order.id, orderNumber: order.order_number },
    });

    await writeAuditLog({
      actorUserId: params.actorUserId || null,
      actorEmail: params.actorEmail || 'system',
      action: 'order_cj_submission_failed',
      entityType: 'order',
      entityId: order.id,
      details: { order_number: order.order_number, error: message },
    });

    return { success: false, error: message };
  }
}
