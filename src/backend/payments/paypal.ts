/**
 * PayPal Orders v2 Adapter (Cross-Border)
 *
 * Compliance note for India-based merchants:
 * - Supports global buyer currencies (USD, GBP, CAD, AED, etc.). Note: INR is NOT supported for international checkout.
 * - Under RBI rules, PayPal India automatically repatriates balances to your linked INR bank account.
 * - Dropshipping accounts may be subject to rolling reserves and require PAN/export purpose codes.
 */

function getPayPalBaseUrl(): string {
  return process.env.PAYPAL_MODE === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';
}

export function getPayPalSettlementCurrency(): string {
  const configured = (process.env.PAYPAL_SETTLEMENT_CURRENCY || 'USD').toUpperCase();
  return configured === 'INR' ? 'USD' : configured;
}

export function estimatePayPalFee(amount: number): number {
  const pct = Number(process.env.PAYPAL_FEE_PERCENT || 4.4) / 100;
  const fixed = Number(process.env.PAYPAL_FEE_FIXED || 0.3);
  return Math.round((amount * pct + fixed) * 100) / 100;
}

async function getPayPalAccessToken(): Promise<string> {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error(
      'PayPal credentials missing. Set PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET.'
    );
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const res = await fetch(`${getPayPalBaseUrl()}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
    signal: AbortSignal.timeout(15000),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || 'PayPal authentication failed');
  }
  return data.access_token as string;
}

export async function createPayPalOrder(params: {
  amount: number;
  currency: string;
  orderNumber: string;
  idempotencyKey: string;
  returnUrl: string;
  cancelUrl: string;
}) {
  const token = await getPayPalAccessToken();
  const res = await fetch(`${getPayPalBaseUrl()}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'PayPal-Request-Id': params.idempotencyKey,
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: params.orderNumber,
          custom_id: params.orderNumber,
          amount: {
            currency_code: params.currency.toUpperCase(),
            value: params.amount.toFixed(2),
          },
        },
      ],
      application_context: {
        brand_name: 'IN DEMAND',
        user_action: 'PAY_NOW',
        return_url: params.returnUrl,
        cancel_url: params.cancelUrl,
      },
    }),
    signal: AbortSignal.timeout(15000),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'PayPal order creation failed');
  }
  const approveLink = (data.links || []).find(
    (l: { rel: string; href: string }) => l.rel === 'approve'
  )?.href as string | undefined;

  return {
    id: data.id as string,
    status: data.status as string,
    approveUrl: approveLink,
  };
}

export async function capturePayPalOrder(paypalOrderId: string) {
  const token = await getPayPalAccessToken();
  const res = await fetch(
    `${getPayPalBaseUrl()}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(15000),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'PayPal capture failed');
  }
  return data;
}

export async function verifyPayPalWebhookSignature(params: {
  headers: Headers;
  rawBody: string;
}): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId) return false;

  try {
    const token = await getPayPalAccessToken();
    const res = await fetch(
      `${getPayPalBaseUrl()}/v1/notifications/verify-webhook-signature`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          auth_algo: params.headers.get('paypal-auth-algo'),
          cert_url: params.headers.get('paypal-cert-url'),
          transmission_id: params.headers.get('paypal-transmission-id'),
          transmission_sig: params.headers.get('paypal-transmission-sig'),
          transmission_time: params.headers.get('paypal-transmission-time'),
          webhook_id: webhookId,
          webhook_event: JSON.parse(params.rawBody),
        }),
        signal: AbortSignal.timeout(15000),
      }
    );
    const data = await res.json();
    return data.verification_status === 'SUCCESS';
  } catch {
    return false;
  }
}

export async function refundPayPalCapture(params: {
  captureId: string;
  amount: number;
  currency: string;
  note?: string;
}) {
  const token = await getPayPalAccessToken();
  const res = await fetch(
    `${getPayPalBaseUrl()}/v2/payments/captures/${encodeURIComponent(params.captureId)}/refund`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: {
          value: params.amount.toFixed(2),
          currency_code: params.currency.toUpperCase(),
        },
        note_to_payer: params.note || 'Refund processed by IN DEMAND',
      }),
      signal: AbortSignal.timeout(15000),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'PayPal refund failed');
  }
  return data as { id: string; status: string };
}
