import { IntegrationStatus } from '../types';

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export function isCJConfigured(): boolean {
  return Boolean(process.env.CJ_API_KEY);
}

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
  );
}

export function isPayPalConfigured(): boolean {
  return Boolean(
    process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET
  );
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/**
 * Safe non-secret integration health summary for admin dashboard & /api/health.
 */
export function getIntegrationStatus(): IntegrationStatus {
  const supabaseMissing: string[] = [];
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) supabaseMissing.push('NEXT_PUBLIC_SUPABASE_URL');
  if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) supabaseMissing.push('NEXT_PUBLIC_SUPABASE_ANON_KEY');
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) supabaseMissing.push('SUPABASE_SERVICE_ROLE_KEY');

  const cjMissing: string[] = [];
  if (!process.env.CJ_API_KEY) cjMissing.push('CJ_API_KEY');

  const rzpMissing: string[] = [];
  if (!process.env.RAZORPAY_KEY_ID) rzpMissing.push('RAZORPAY_KEY_ID');
  if (!process.env.RAZORPAY_KEY_SECRET) rzpMissing.push('RAZORPAY_KEY_SECRET');
  if (!process.env.RAZORPAY_WEBHOOK_SECRET) rzpMissing.push('RAZORPAY_WEBHOOK_SECRET');

  const ppMissing: string[] = [];
  if (!process.env.PAYPAL_CLIENT_ID) ppMissing.push('PAYPAL_CLIENT_ID');
  if (!process.env.PAYPAL_CLIENT_SECRET) ppMissing.push('PAYPAL_CLIENT_SECRET');
  if (!process.env.PAYPAL_WEBHOOK_ID) ppMissing.push('PAYPAL_WEBHOOK_ID');

  const emailMissing: string[] = [];
  if (!process.env.RESEND_API_KEY) emailMissing.push('RESEND_API_KEY');
  if (!process.env.EMAIL_FROM) emailMissing.push('EMAIL_FROM');

  return {
    supabase: {
      configured: supabaseMissing.length === 0,
      label: supabaseMissing.length === 0 ? 'Connected' : 'Credentials Required',
      missingEnv: supabaseMissing,
    },
    cj: {
      configured: cjMissing.length === 0,
      label: cjMissing.length === 0 ? 'API Key Configured' : 'API Key Required',
      missingEnv: cjMissing,
      mode: process.env.CJ_FULFILLMENT_MODE || 'manual',
      payType: process.env.CJ_ORDER_PAY_TYPE || '3',
    },
    razorpay: {
      configured: isRazorpayConfigured(),
      webhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
      settlementCurrency: process.env.RAZORPAY_SETTLEMENT_CURRENCY || 'USD',
      missingEnv: rzpMissing,
      note: 'Requires Razorpay International (PA-CB) KYC and dropshipping underwriting approval for India-based merchants. Provides e-FIRC support.',
    },
    paypal: {
      configured: isPayPalConfigured(),
      webhookConfigured: Boolean(process.env.PAYPAL_WEBHOOK_ID),
      mode: process.env.PAYPAL_MODE || 'sandbox',
      settlementCurrency: process.env.PAYPAL_SETTLEMENT_CURRENCY || 'USD',
      missingEnv: ppMissing,
      note: 'PayPal India requires auto-repatriation to INR under RBI rules, PAN/purpose codes, and may apply rolling reserves on dropshipping accounts.',
    },
    email: {
      configured: isEmailConfigured(),
      provider: 'Resend',
      missingEnv: emailMissing,
    },
    exchangeRates: {
      configured: true,
      provider: process.env.EXCHANGE_RATE_API_URL
        ? new URL(process.env.EXCHANGE_RATE_API_URL).hostname
        : 'open.er-api.com',
    },
  };
}
