/**
 * Transactional Email Service (Resend API)
 *
 * Supports all required ecommerce lifecycle notifications.
 * Gracefully reports `skipped` when RESEND_API_KEY / EMAIL_FROM are not configured.
 */

export type EmailTemplate =
  | 'welcome'
  | 'order_confirmation'
  | 'payment_confirmation'
  | 'payment_failed'
  | 'shipment_confirmation'
  | 'tracking_update'
  | 'delivery_confirmation'
  | 'refund_confirmation'
  | 'support_ticket_received';

interface SendEmailResult {
  sent: boolean;
  skipped?: boolean;
  id?: string;
  error?: string;
}

function wrapLayout(title: string, bodyHtml: string): string {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return `
    <div style="font-family:Inter,Arial,sans-serif;background:#F8FAFC;padding:32px 16px;color:#0A0A0A;">
      <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E7EB;border-radius:16px;overflow:hidden;">
        <div style="background:#0A0A0A;padding:24px 32px;display:flex;align-items:center;justify-content:space-between;">
          <span style="color:#FFFFFF;font-size:20px;font-weight:800;letter-spacing:0.08em;">IN <span style="color:#0066FF;">DEMAND</span></span>
        </div>
        <div style="padding:32px;">
          <h1 style="margin:0 0 16px;font-size:22px;font-weight:700;color:#0A0A0A;">${title}</h1>
          ${bodyHtml}
        </div>
        <div style="padding:20px 32px;background:#F8FAFC;border-top:1px solid #E5E7EB;font-size:12px;color:#6B7280;">
          Trending Products. Smarter Living. &middot; <a href="${siteUrl}/track-order" style="color:#0066FF;text-decoration:none;">Track Your Order</a> &middot; <a href="${siteUrl}/contact" style="color:#0066FF;text-decoration:none;">Support</a>
        </div>
      </div>
    </div>
  `;
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  title: string;
  bodyHtml: string;
  template: EmailTemplate;
}): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    console.info(
      `[Email] Skipped "${params.template}" to ${params.to} (RESEND_API_KEY or EMAIL_FROM not configured)`
    );
    return { sent: false, skipped: true };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: wrapLayout(params.title, params.bodyHtml),
      }),
      signal: AbortSignal.timeout(10000),
    });

    const data = await res.json();
    if (!res.ok) {
      return { sent: false, error: data.message || 'Email delivery failed' };
    }
    return { sent: true, id: data.id };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : 'Email network error',
    };
  }
}

export async function sendOrderConfirmedEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  displayTotal: string;
}) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return sendTransactionalEmail({
    to: params.to,
    template: 'payment_confirmation',
    subject: `Order Confirmed — ${params.orderNumber} | IN DEMAND`,
    title: 'Your order is confirmed!',
    bodyHtml: `
      <p style="font-size:15px;line-height:1.6;color:#374151;">Hi ${params.customerName},</p>
      <p style="font-size:15px;line-height:1.6;color:#374151;">Thank you for shopping with IN DEMAND. We have verified your payment of <strong>${params.displayTotal}</strong> for order <strong>${params.orderNumber}</strong>.</p>
      <p style="font-size:15px;line-height:1.6;color:#374151;">We will send another update once your order is dispatched with carrier tracking details.</p>
      <p style="margin-top:24px;">
        <a href="${siteUrl}/track-order?order=${encodeURIComponent(params.orderNumber)}" style="display:inline-block;background:#0066FF;color:#FFFFFF;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:600;">Track Order</a>
      </p>
    `,
  });
}

export async function sendShipmentEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  trackingNumber: string;
  carrier?: string;
}) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return sendTransactionalEmail({
    to: params.to,
    template: 'shipment_confirmation',
    subject: `Your order ${params.orderNumber} has shipped!`,
    title: 'On its way!',
    bodyHtml: `
      <p style="font-size:15px;line-height:1.6;color:#374151;">Hi ${params.customerName},</p>
      <p style="font-size:15px;line-height:1.6;color:#374151;">Great news — order <strong>${params.orderNumber}</strong> has shipped${params.carrier ? ` via ${params.carrier}` : ''}.</p>
      <div style="background:#F8FAFC;border:1px solid #E5E7EB;border-radius:12px;padding:16px;margin:20px 0;">
        <div style="font-size:12px;color:#6B7280;text-transform:uppercase;">Tracking Number</div>
        <div style="font-size:18px;font-weight:700;color:#0A0A0A;margin-top:4px;">${params.trackingNumber}</div>
      </div>
      <a href="${siteUrl}/track-order?order=${encodeURIComponent(params.orderNumber)}" style="display:inline-block;background:#0066FF;color:#FFFFFF;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:600;">View Tracking Progress</a>
    `,
  });
}

export async function sendRefundEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  amount: string;
}) {
  return sendTransactionalEmail({
    to: params.to,
    template: 'refund_confirmation',
    subject: `Refund Processed — ${params.orderNumber} | IN DEMAND`,
    title: 'Refund confirmation',
    bodyHtml: `
      <p style="font-size:15px;line-height:1.6;color:#374151;">Hi ${params.customerName},</p>
      <p style="font-size:15px;line-height:1.6;color:#374151;">A refund of <strong>${params.amount}</strong> has been processed for order <strong>${params.orderNumber}</strong>. Depending on your bank or card issuer, funds typically appear within 5–10 business days.</p>
    `,
  });
}
