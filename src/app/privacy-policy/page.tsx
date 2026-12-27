import React from 'react';
import { StoreShell } from '@/frontend/components/layout/StoreShell';
import { BRAND } from '@/lib/constants';

export default function PrivacyPolicyPage() {
  return (
    <StoreShell>
      <article className="container-app py-14 max-w-3xl prose prose-sm prose-slate">
        <h1 className="font-display text-3xl font-extrabold text-brand-ink">Privacy Policy</h1>
        <p>This policy explains how <strong>{BRAND.name}</strong> collects, protects, and uses customer information.</p>
        <h2>Information We Collect</h2>
        <p>When you place an order, register an account, or contact support, we collect necessary contact, shipping, and order details. <strong>We never collect or store raw credit/debit card numbers or CVV codes.</strong></p>
        <h2>How We Use Your Data</h2>
        <ul>
          <li>Processing and fulfilling orders with our logistics and fulfillment partners (e.g., CJdropshipping).</li>
          <li>Sending transactional order confirmation, shipping, tracking, and refund emails.</li>
          <li>Providing customer support and fraud prevention.</li>
        </ul>
        <h2>Data Protection & Access Control</h2>
        <p>Customer data is protected by authenticated sessions and PostgreSQL Row Level Security so customers can never access another customer&apos;s orders or profile. Contact <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a> for data requests.</p>
      </article>
    </StoreShell>
  );
}
