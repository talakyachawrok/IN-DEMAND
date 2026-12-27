'use client';

import { apiFetch } from '@/lib/api';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, Truck, Package, MapPin, AlertCircle } from 'lucide-react';
import { StoreShell } from '@/components/layout/StoreShell';
import { ORDER_STATUS_META } from '@/lib/constants';
import { formatDateTime } from '@/lib/utils';
import { OrderStatus } from '@/types';

function TrackOrderInner() {
  const sp = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(sp.get('order') || '');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    order_number: string;
    order_status: OrderStatus;
    payment_status: string;
    shipping_country_code: string;
    shipping_method: string | null;
    created_at: string;
    shipments: Array<{
      id: string;
      carrier: string | null;
      logistic_name: string | null;
      tracking_number: string | null;
      status: string;
      events: Array<{ id: string; event_time: string; status: string; location: string | null; description: string }>;
    }>;
  } | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await apiFetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber, email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not locate order.');
      setResult(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tracking lookup failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-app py-14 max-w-2xl">
      <div className="text-center mb-10">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-blue-light text-brand-blue">
          <Truck className="h-6 w-6" />
        </div>
        <h1 className="font-display text-3xl font-extrabold">Track Your Order</h1>
        <p className="mt-2 text-sm text-gray-600">
          Enter your order number and checkout email to view real verified shipping updates.
        </p>
      </div>

      <form onSubmit={handleTrack} className="rounded-3xl border border-gray-100 bg-brand-surface p-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-gray-700">Order Number</label>
            <input required placeholder="e.g. IND-251225-A1B2C3" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} className="input-field mt-1" />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-700">Email Address</label>
            <input required type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field mt-1" />
          </div>
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          <Search className="h-4 w-4" /> {loading ? 'Checking Status...' : 'Track Order'}
        </button>
      </form>

      {error && (
        <div className="mt-6 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {result && (
        <div className="mt-8 rounded-3xl border border-gray-100 bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
            <div>
              <p className="text-xs text-gray-500">Order</p>
              <p className="font-display text-lg font-extrabold">{result.order_number}</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${ORDER_STATUS_META[result.order_status]?.color || 'bg-gray-100'}`}>
              {ORDER_STATUS_META[result.order_status]?.label || result.order_status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
            <div><span className="text-gray-500">Placed</span><p className="font-semibold mt-0.5">{formatDateTime(result.created_at)}</p></div>
            <div><span className="text-gray-500">Destination</span><p className="font-semibold mt-0.5">{result.shipping_country_code}</p></div>
            <div><span className="text-gray-500">Payment</span><p className="font-semibold uppercase mt-0.5">{result.payment_status}</p></div>
          </div>

          {result.shipments.length === 0 ? (
            <div className="rounded-2xl bg-brand-surface p-4 text-sm text-gray-600 flex items-center gap-2">
              <Package className="h-4 w-4 text-brand-blue" /> Your order has not been dispatched with a carrier tracking number yet.
            </div>
          ) : (
            result.shipments.map((s) => (
              <div key={s.id} className="space-y-3 rounded-2xl border border-gray-100 p-4">
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <span className="font-bold">{s.carrier || s.logistic_name || 'Carrier Pending'}</span>
                  <span className="font-mono text-xs font-semibold text-brand-blue">
                    {s.tracking_number || 'Tracking number awaiting carrier issue'}
                  </span>
                </div>
                {s.events && s.events.length > 0 ? (
                  <ol className="space-y-3 border-l-2 border-brand-blue/20 pl-4 mt-3">
                    {s.events.map((ev) => (
                      <li key={ev.id} className="text-xs">
                        <p className="font-bold text-brand-ink">{ev.description}</p>
                        <p className="text-gray-500 flex items-center gap-1 mt-0.5">
                          {ev.location && <><MapPin className="h-3 w-3" /> {ev.location} · </>}
                          {formatDateTime(ev.event_time)}
                        </p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-xs text-gray-500">No carrier scan events recorded yet.</p>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <StoreShell>
      <Suspense fallback={<div className="container-app py-20 text-center text-sm text-gray-500">Loading...</div>}>
        <TrackOrderInner />
      </Suspense>
    </StoreShell>
  );
}
