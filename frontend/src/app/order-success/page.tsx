'use client';

import { apiFetch } from '@/lib/api';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { StoreShell } from '@/components/layout/StoreShell';
import { useStore } from '@/components/providers/StoreProvider';

function OrderSuccessInner() {
  const sp = useSearchParams();
  const orderNumber = sp.get('order') || '';
  const provider = sp.get('provider');
  const paypalToken = sp.get('token');
  const { clearCart } = useStore();
  const [status, setStatus] = useState<'verifying' | 'confirmed' | 'pending' | 'error'>(
    provider === 'paypal' && paypalToken ? 'verifying' : 'pending'
  );
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (provider === 'paypal' && paypalToken) {
      apiFetch('/api/checkout/paypal/capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paypalOrderId: paypalToken }),
      })
        .then(async (r) => ({ ok: r.ok, data: await r.json() }))
        .then(({ ok, data }) => {
          if (ok) {
            setStatus('confirmed');
            clearCart();
          } else {
            setStatus('error');
            setMsg(data.error || 'Could not verify PayPal capture.');
          }
        })
        .catch(() => {
          setStatus('error');
          setMsg('Network error verifying payment.');
        });
    }
  }, [provider, paypalToken, clearCart]);

  return (
    <div className="container-app py-20 max-w-xl text-center">
      {status === 'confirmed' ? (
        <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500 mb-4" />
      ) : status === 'error' ? (
        <AlertCircle className="mx-auto h-14 w-14 text-rose-500 mb-4" />
      ) : (
        <Clock className="mx-auto h-14 w-14 text-brand-blue mb-4" />
      )}
      <h1 className="font-display text-3xl font-extrabold">
        {status === 'confirmed'
          ? 'Payment Verified & Order Confirmed!'
          : status === 'verifying'
          ? 'Verifying Payment...'
          : status === 'error'
          ? 'Payment Verification Pending'
          : 'Awaiting Webhook Confirmation'}
      </h1>
      <p className="mt-3 text-sm text-gray-600">
        {status === 'confirmed'
          ? `Your order ${orderNumber} is confirmed and queued for fulfillment.`
          : msg ||
            `Order reference ${orderNumber || '—'}. For security, orders are only marked paid after verified payment gateway confirmation.`}
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href={orderNumber ? `/track-order?order=${encodeURIComponent(orderNumber)}` : '/track-order'} className="btn-primary">
          Track Order
        </Link>
        <Link href="/shop" className="btn-outline">Continue Shopping</Link>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <StoreShell>
      <Suspense fallback={<div className="container-app py-20 text-center text-sm text-gray-500">Loading...</div>}>
        <OrderSuccessInner />
      </Suspense>
    </StoreShell>
  );
}
