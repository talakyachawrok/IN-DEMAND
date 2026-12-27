'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Lock, AlertCircle, Tag, CreditCard, ShieldCheck } from 'lucide-react';
import { apiFetch } from '@/lib/api';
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
      if (!res.ok) throw new Error(data.error || 'Checkout could not be initialized.');

      if (data.provider === 'paypal' && data.approveUrl) {
        window.location.href = data.approveUrl;
        return;
      }

      setError(
        `Order ${data.orderNumber} initialized with Razorpay (${data.razorpayOrderId}). Complete payment via tokenized Razorpay Checkout JS — confirmation happens strictly through signed webhooks.`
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
        <div className="container-app py-24 text-center space-y-4">
          <p className="eyebrow">Checkout</p>
          <h1 className="font-serif italic text-3xl text-brand-ink">Your shopping bag is empty</h1>
          <Link href="/shop" className="btn-primary inline-flex mt-2">Return to Collection</Link>
        </div>
      </StoreShell>
    );
  }

  return (
    <StoreShell>
      <div className="container-app py-12 lg:py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-brand-border pb-6">
          <div>
            <p className="eyebrow mb-1">IN DEMAND</p>
            <h1 className="font-display text-3xl font-semibold sm:text-4xl">Secure Checkout</h1>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-muted">
            <Lock className="h-3.5 w-3.5 stroke-[1.6]" /> Server-Verified Payment
          </span>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-12 lg:grid-cols-12">
          {/* Left Column: Customer, Shipping & Payment */}
          <div className="lg:col-span-7 space-y-10">
            <section className="space-y-5">
              <div className="border-b border-brand-border/70 pb-3">
                <h2 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-brand-ink">
                  1. Contact & Shipping
                </h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <input required placeholder="Full name" value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} className="input-field" />
                <input required type="email" placeholder="Email address" value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} className="input-field" />
                <input required placeholder="Phone (with country code)" value={form.customer_phone} onChange={(e) => setForm({ ...form, customer_phone: e.target.value })} className="input-field" />
                <select value={form.country_code} onChange={(e) => setForm({ ...form, country_code: e.target.value })} className="input-field">
                  {TARGET_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.name}</option>
                  ))}
                </select>
              </div>
              <input required placeholder="Street address" value={form.address_line1} onChange={(e) => setForm({ ...form, address_line1: e.target.value })} className="input-field" />
              <input placeholder="Apartment, suite, building (optional)" value={form.address_line2} onChange={(e) => setForm({ ...form, address_line2: e.target.value })} className="input-field" />
              <div className="grid gap-4 sm:grid-cols-3">
                <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-field" />
                <input required placeholder="State / Emirate" value={form.state_province} onChange={(e) => setForm({ ...form, state_province: e.target.value })} className="input-field" />
                <input required placeholder="Postal / ZIP" value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} className="input-field" />
              </div>
            </section>

            <section className="space-y-5">
              <div className="border-b border-brand-border/70 pb-3">
                <h2 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-brand-ink flex items-center gap-2">
                  <CreditCard className="h-4 w-4 stroke-[1.5]" /> 2. Payment Method
                </h2>
              </div>
              <p className="text-xs leading-relaxed text-brand-muted">
                We never store raw card details or CVV codes. Prices display in <strong>{currency}</strong>; final settlement currency is confirmed transparently with the gateway.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setProvider('razorpay')}
                  className={`rounded-2xl border p-5 text-left transition ${
                    provider === 'razorpay' ? 'border-brand-ink bg-brand-surface' : 'border-brand-border hover:border-brand-ink/40'
                  }`}
                >
                  <div className="font-display font-semibold text-sm text-brand-ink">Razorpay International</div>
                  <div className="text-xs text-brand-muted mt-1">Cards & International Payments (PA-CB)</div>
                </button>
                <button
                  type="button"
                  onClick={() => setProvider('paypal')}
                  className={`rounded-2xl border p-5 text-left transition ${
                    provider === 'paypal' ? 'border-brand-ink bg-brand-surface' : 'border-brand-border hover:border-brand-ink/40'
                  }`}
                >
                  <div className="font-display font-semibold text-sm text-brand-ink">PayPal Express</div>
                  <div className="text-xs text-brand-muted mt-1">Global Buyer Protection (USD)</div>
                </button>
              </div>
            </section>

            {error && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Right Column: Sticky Minimalist Order Summary */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-brand-border bg-brand-surface p-7 sm:p-8 space-y-6 lg:sticky lg:top-28">
              <h2 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-brand-ink">
                Order Summary
              </h2>
              <ul className="divide-y divide-brand-border text-sm">
                {cart.map((i) => (
                  <li key={i.key} className="flex justify-between gap-3 py-3">
                    <div>
                      <p className="font-medium text-brand-ink">{i.title} × {i.quantity}</p>
                      {i.variantTitle && <p className="text-xs text-brand-muted mt-0.5">{i.variantTitle}</p>}
                    </div>
                    <span className="font-semibold whitespace-nowrap">{formatPrice(i.unitPrice * i.quantity)}</span>
                  </li>
                ))}
              </ul>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="h-3.5 w-3.5 text-brand-subtle absolute left-4 top-1/2 -translate-y-1/2" />
                  <input value={couponInput} onChange={(e) => setCouponInput(e.target.value)} placeholder="Promo code" className="input-field rounded-full pl-10 py-2.5 text-xs" />
                </div>
                <button type="button" onClick={handleApplyCoupon} className="btn-outline py-2.5 px-5">Apply</button>
              </div>
              {couponMsg && <p className="text-xs font-medium text-brand-ink">{couponMsg}</p>}

              <div className="space-y-2.5 border-t border-brand-border pt-5 text-sm">
                <div className="flex justify-between text-brand-muted"><span>Subtotal</span><span className="text-brand-ink">{formatPrice(cartSubtotalUsd)}</span></div>
                {discountUsd > 0 && <div className="flex justify-between text-emerald-800"><span>Discount</span><span>-{formatPrice(discountUsd)}</span></div>}
                <div className="flex justify-between text-brand-muted"><span>Shipping Estimate</span><span className="text-brand-ink">{estShippingUsd === 0 ? 'Complimentary' : formatPrice(estShippingUsd)}</span></div>
                <div className="flex justify-between border-t border-brand-border pt-4 font-display text-lg font-semibold text-brand-ink">
                  <span>Total ({currency})</span>
                  <span>{formatPrice(estTotalUsd)}</span>
                </div>
                <p className="text-[11px] leading-relaxed text-brand-muted">
                  Base accounting: USD (${estTotalUsd.toFixed(2)}). You are never charged silently in a different currency.
                </p>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-4">
                {submitting ? 'Preparing Session...' : 'Proceed to Payment'}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-brand-muted">
                <ShieldCheck className="h-3.5 w-3.5 stroke-[1.5]" /> Encrypted · Verified Order Confirmation
              </p>
            </div>
          </div>
        </form>
      </div>
    </StoreShell>
  );
}
