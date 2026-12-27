'use client';

import { apiFetch } from '@/lib/api';

import React, { useState } from 'react';
import Link from 'next/link';
import { Lock, AlertCircle, Tag, CreditCard } from 'lucide-react';
import { StoreShell } from '@/components/layout/StoreShell';
import { useStore } from '@/components/providers/StoreProvider';
import { TARGET_COUNTRIES } from '@/lib/constants';

export default function CheckoutPage() {
  const { cart, cartSubtotalUsd, currency, formatPrice } = useStore();
  const [form, setForm] = useState({
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state_province: '',
    postal_code: '',
    country_code: 'US',
    customer_notes: '',
  });
  const [provider, setProvider] = useState<'razorpay' | 'paypal'>('razorpay');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const countryObj = TARGET_COUNTRIES.find((c) => c.code === form.country_code) || TARGET_COUNTRIES[0];
  const discountUsd = appliedCoupon?.discountAmount || 0;
  const estShippingUsd = cartSubtotalUsd - discountUsd >= 75 ? 0 : 6.95;
  const estTotalUsd = Math.max(0, cartSubtotalUsd - discountUsd + estShippingUsd);

  const handleApplyCoupon = async () => {
    setCouponMsg('');
    if (!couponInput.trim()) return;
    const res = await apiFetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: couponInput.trim(), subtotal: cartSubtotalUsd }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAppliedCoupon(null);
      setCouponMsg(data.error || 'Invalid coupon');
      return;
    }
    setAppliedCoupon({ code: data.code, discountAmount: data.discountAmount });
    setCouponMsg(`Applied ${data.code}: -${formatPrice(data.discountAmount)}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const idempotencyKey = `ind-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const res = await apiFetch('/api/checkout/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: form.customer_name,
          customer_email: form.customer_email,
          customer_phone: form.customer_phone,
          shipping_address: {
            recipient_name: form.customer_name,
            phone: form.customer_phone,
            address_line1: form.address_line1,
            address_line2: form.address_line2,
            city: form.city,
            state_province: form.state_province,
            postal_code: form.postal_code,
            country_code: countryObj.code,
            country_name: countryObj.name,
          },
          items: cart.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
          display_currency: currency,
          payment_provider: provider,
          coupon_code: appliedCoupon?.code || null,
          customer_notes: form.customer_notes,
          idempotency_key: idempotencyKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Checkout could not be initialized.');
      }

      if (data.provider === 'paypal' && data.approveUrl) {
        window.location.href = data.approveUrl;
        return;
      }

      setError(
        `Order ${data.orderNumber} initialized with Razorpay (${data.razorpayOrderId}). Load Razorpay Checkout JS SDK in production to complete tokenized card payment — payments are confirmed strictly via signed webhooks.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout error');
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <StoreShell>
        <div className="container-app py-20 text-center">
          <h1 className="font-display text-2xl font-bold">Your cart is empty</h1>
          <Link href="/shop" className="btn-primary mt-5">Return to Shop</Link>
        </div>
      </StoreShell>
    );
  }

  return (
    <StoreShell>
      <div className="container-app py-12">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="font-display text-3xl font-extrabold">Secure Checkout</h1>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
            <Lock className="h-3.5 w-3.5" /> Server-Verified Payment
          </span>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-8">
            {/* Contact & Shipping */}
            <div className="rounded-3xl border border-gray-100 bg-white p-6 space-y-4">
              <h2 className="font-display text-lg font-bold">Contact & Shipping Address</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <input required placeholder="Full Name" value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} className="input-field" />
                <input required type="email" placeholder="Email Address" value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} className="input-field" />
                <input required placeholder="Phone (with country code)" value={form.customer_phone} onChange={(e) => setForm({ ...form, customer_phone: e.target.value })} className="input-field" />
                <select value={form.country_code} onChange={(e) => setForm({ ...form, country_code: e.target.value })} className="input-field">
                  {TARGET_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.flag} {c.name}</option>
                  ))}
                </select>
              </div>
              <input required placeholder="Street Address" value={form.address_line1} onChange={(e) => setForm({ ...form, address_line1: e.target.value })} className="input-field" />
              <input placeholder="Apartment, suite, building (optional)" value={form.address_line2} onChange={(e) => setForm({ ...form, address_line2: e.target.value })} className="input-field" />
              <div className="grid gap-4 sm:grid-cols-3">
                <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-field" />
                <input required placeholder="State / Emirate" value={form.state_province} onChange={(e) => setForm({ ...form, state_province: e.target.value })} className="input-field" />
                <input required placeholder="Postal / ZIP" value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} className="input-field" />
              </div>
            </div>

            {/* Payment Method */}
            <div className="rounded-3xl border border-gray-100 bg-white p-6 space-y-4">
              <h2 className="font-display text-lg font-bold flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-brand-blue" /> Payment Gateway
              </h2>
              <p className="text-xs text-gray-500">
                We never store raw card details or CVV. Displayed currency is <strong>{currency}</strong>; final settlement currency is explicitly confirmed with the gateway before charging.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setProvider('razorpay')}
                  className={`rounded-2xl border p-4 text-left transition ${provider === 'razorpay' ? 'border-brand-blue bg-brand-blue-light/50' : 'border-gray-200'}`}
                >
                  <div className="font-display font-bold text-sm">Razorpay International</div>
                  <div className="text-xs text-gray-500 mt-0.5">Credit / Debit Cards (PA-CB KYC)</div>
                </button>
                <button
                  type="button"
                  onClick={() => setProvider('paypal')}
                  className={`rounded-2xl border p-4 text-left transition ${provider === 'paypal' ? 'border-brand-blue bg-brand-blue-light/50' : 'border-gray-200'}`}
                >
                  <div className="font-display font-bold text-sm">PayPal Express</div>
                  <div className="text-xs text-gray-500 mt-0.5">Global Buyer Protection (USD)</div>
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-900">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Summary */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-gray-100 bg-brand-surface p-6 space-y-5 sticky top-24">
              <h2 className="font-display text-lg font-bold">Order Summary</h2>
              <ul className="divide-y divide-gray-200 text-sm">
                {cart.map((i) => (
                  <li key={i.key} className="flex justify-between gap-3 py-2.5">
                    <div>
                      <p className="font-semibold text-brand-ink">{i.title} × {i.quantity}</p>
                      {i.variantTitle && <p className="text-xs text-gray-500">{i.variantTitle}</p>}
                    </div>
                    <span className="font-bold whitespace-nowrap">{formatPrice(i.unitPrice * i.quantity)}</span>
                  </li>
                ))}
              </ul>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input value={couponInput} onChange={(e) => setCouponInput(e.target.value)} placeholder="Coupon code" className="input-field pl-9" />
                </div>
                <button type="button" onClick={handleApplyCoupon} className="btn-outline">Apply</button>
              </div>
              {couponMsg && <p className="text-xs font-medium text-brand-blue">{couponMsg}</p>}

              <div className="space-y-2 border-t border-gray-200 pt-4 text-sm">
                <div className="flex justify-between"><span className="text-gray-600">Subtotal</span><span>{formatPrice(cartSubtotalUsd)}</span></div>
                {discountUsd > 0 && <div className="flex justify-between text-emerald-700"><span>Discount</span><span>-{formatPrice(discountUsd)}</span></div>}
                <div className="flex justify-between"><span className="text-gray-600">Shipping Estimate</span><span>{estShippingUsd === 0 ? 'Free' : formatPrice(estShippingUsd)}</span></div>
                <div className="flex justify-between border-t border-gray-200 pt-3 font-display text-lg font-extrabold">
                  <span>Estimated Total ({currency})</span>
                  <span>{formatPrice(estTotalUsd)}</span>
                </div>
                <p className="text-[11px] text-gray-500">
                  Base accounting currency: USD (${estTotalUsd.toFixed(2)}). You will never be silently charged in a different currency than confirmed at the gateway.
                </p>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5 text-base">
                {submitting ? 'Creating Secure Session...' : 'Continue to Payment'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </StoreShell>
  );
}
