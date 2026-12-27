import React from 'react';
import { StoreShell } from '@/frontend/components/layout/StoreShell';
import { BRAND } from '@/lib/constants';

export default function RefundPolicyPage() {
  return (
    <StoreShell>
      <article className="container-app py-14 max-w-3xl prose prose-sm prose-slate">
        <h1 className="font-display text-3xl font-extrabold text-brand-ink">Refund & Return Policy</h1>
        <p>At <strong>{BRAND.name}</strong>, customer satisfaction and transparency matter.</p>
        <h2>Eligible Returns & Refunds</h2>
        <ul>
          <li>Items arriving damaged, defective, or incorrect upon delivery.</li>
          <li>Orders confirmed lost in transit after carrier verification.</li>
          <li>Eligible cancellation requests submitted prior to supplier dispatch.</li>
        </ul>
        <h2>How to Request a Refund</h2>
        <p>Contact <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a> or open a ticket through our Contact page with your order number, email address, and supporting photos (if damaged/defective).</p>
        <h2>Refund Processing</h2>
        <p>Approved refunds are issued back to the original payment method through our payment gateway provider (Razorpay or PayPal). Settlement times depend on your bank or card issuer (typically 5–10 business days).</p>
      </article>
    </StoreShell>
  );
}
