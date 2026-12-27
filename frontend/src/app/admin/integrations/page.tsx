'use client';

import { apiFetch } from '@/lib/api';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { IntegrationStatus } from '@/types';

export default function AdminIntegrationsPage() {
  const [status, setStatus] = useState<IntegrationStatus | null>(null);

  useEffect(() => {
    apiFetch('/api/health').then((r) => r.json()).then((d) => setStatus(d.integrations || null));
  }, []);

  if (!status) return <p className="py-12 text-center text-sm text-gray-500">Checking integrations...</p>;

  const cards = [
    {
      name: 'Supabase PostgreSQL & Auth',
      ok: status.supabase.configured,
      detail: status.supabase.label,
      missing: status.supabase.missingEnv,
      note: 'Powers database, authentication, storage, and Row Level Security.',
    },
    {
      name: 'CJdropshipping Official API 2.0',
      ok: status.cj.configured,
      detail: `Mode: ${status.cj.mode} · payType: ${status.cj.payType}`,
      missing: status.cj.missingEnv,
      note: 'Official endpoints at developers.cjdropshipping.com/api2.0. Never exposes CJ_API_KEY to the browser.',
    },
    {
      name: 'Razorpay International (PA-CB)',
      ok: status.razorpay.configured && status.razorpay.webhookConfigured,
      detail: `Settlement: ${status.razorpay.settlementCurrency} · Webhook: ${status.razorpay.webhookConfigured ? 'Set' : 'Missing'}`,
      missing: status.razorpay.missingEnv,
      note: status.razorpay.note,
      webhook: '/api/webhooks/razorpay',
    },
    {
      name: 'PayPal India (Cross-Border)',
      ok: status.paypal.configured && status.paypal.webhookConfigured,
      detail: `Mode: ${status.paypal.mode} · Settlement: ${status.paypal.settlementCurrency} · Webhook: ${status.paypal.webhookConfigured ? 'Set' : 'Missing'}`,
      missing: status.paypal.missingEnv,
      note: status.paypal.note,
      webhook: '/api/webhooks/paypal',
    },
    {
      name: 'Transactional Email (Resend)',
      ok: status.email.configured,
      detail: status.email.provider,
      missing: status.email.missingEnv,
      note: 'Sends order confirmations, shipping updates, refunds, and support ticket acknowledgements.',
    },
    {
      name: 'Exchange Rates Provider',
      ok: true,
      detail: status.exchangeRates.provider,
      missing: [],
      note: 'Refreshes USD, AED, SAR, GBP, INR, and CAD rates hourly.',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Integrations & Credentials Status</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          All secrets are configured strictly via server environment variables (<code>.env.local</code> / Vercel). Secret values are never displayed here.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {cards.map((c) => (
          <div key={c.name} className="rounded-3xl border border-gray-100 bg-white p-6 space-y-3 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold">{c.name}</h2>
                <p className="text-xs text-gray-500 mt-0.5">{c.detail}</p>
              </div>
              {c.ok ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Ready
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5" /> Awaiting Setup
                </span>
              )}
            </div>
            <p className="text-xs leading-relaxed text-gray-600">{c.note}</p>
            {c.webhook && (
              <p className="text-[11px] text-gray-500">Webhook URL: <code className="rounded bg-gray-100 px-1.5 py-0.5">{c.webhook}</code></p>
            )}
            {c.missing.length > 0 && (
              <div className="rounded-xl bg-brand-surface p-3 text-[11px]">
                <span className="font-bold text-gray-700">Missing env vars:</span>{' '}
                <code className="text-rose-600">{c.missing.join(', ')}</code>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
