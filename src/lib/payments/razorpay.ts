import crypto from 'crypto';

/**
 * Razorpay International Payment Gateway Adapter
 *
 * Compliance note for India-based merchants:
 * - Requires RBI PA-CB international payment activation & KYC approval.
 * - Dropshipping stores undergo manual underwriting review.
 * - Supports Visa/Mastercard/Amex/Diners in international currencies; settles in INR with e-FIRC.
 * - NEVER trust frontend callbacks alone; always verify via HMAC-SHA256 signed webhooks.
 */

const RAZORPAY_API = 'https://api.razorpay.com/v1';

function getAuthHeader(): string {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error(
      'Razorpay credentials missing. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.'
    );
  }
  return 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');
}

export function getRazorpaySettlementCurrency(): string {
  return (process.env.RAZORPAY_SETTLEMENT_CURRENCY || 'USD').toUpperCase();
}

export function estimateRazorpayFee(amount: number): number {
  const pct = Number(process.env.RAZORPAY_FEE_PERCENT || 3.0) / 100;
  const fixed = Number(process.env.RAZORPAY_FEE_FIXED || 0);
  return Math.round((amount * pct + fixed) * 100) / 100;
}

export async function createRazorpayOrder(params: {
  amount: number; // major units, e.g., 29.99
  currency: string;
  receipt: string; // internal order_number
  notes?: Record<string, string>;
}) {
  const amountSubunits = Math.round(params.amount * 100);
  const res = await fetch(`${RAZORPAY_API}/orders`, {
    method: 'POST',
    headers: {
      Authorization: getAuthHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountSubunits,
      currency: params.currency.toUpperCase(),
      receipt: params.receipt,
      notes: params.notes || {},
    }),
    signal: AbortSignal.timeout(15000),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.description || 'Razorpay order creation failed');
  }
  return data as {
    id: string;
    amount: number;
    currency: string;
    receipt: string;
    status: string;
  };
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string | null
): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;

  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export async function fetchRazorpayPayment(paymentId: string) {
  const res = await fetch(`${RAZORPAY_API}/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: getAuthHeader() },
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.description || 'Failed to fetch Razorpay payment');
  }
  return data as {
    id: string;
    order_id: string;
    amount: number;
    currency: string;
    status: string;
    fee?: number;
    method?: string;
    error_description?: string;
  };
}

export async function refundRazorpayPayment(params: {
  paymentId: string;
  amount: number;
  notes?: Record<string, string>;
}) {
  const res = await fetch(
    `${RAZORPAY_API}/payments/${encodeURIComponent(params.paymentId)}/refund`,
    {
      method: 'POST',
      headers: {
        Authorization: getAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(params.amount * 100),
        notes: params.notes || {},
      }),
      signal: AbortSignal.timeout(15000),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.description || 'Razorpay refund failed');
  }
  return data as { id: string; amount: number; currency: string; status: string };
}
