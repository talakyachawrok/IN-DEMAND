import React from 'react';
import { StoreShell } from '@/frontend/components/layout/StoreShell';
import { BRAND } from '@/lib/constants';

export default function TermsPage() {
  return (
    <StoreShell>
      <article className="container-app py-14 max-w-3xl prose prose-sm prose-slate">
        <h1 className="font-display text-3xl font-extrabold text-brand-ink">Terms & Conditions</h1>
        <p>Welcome to <strong>{BRAND.name}</strong> ({BRAND.tagline}). By using this website you agree to these terms.</p>
        <h2>Pricing & Currency</h2>
        <p>Store catalog prices are maintained in our configured base currency (USD) and converted for display convenience across USD, AED, SAR, GBP, INR, and CAD. Final settlement currency charged by the payment gateway is explicitly displayed at checkout.</p>
        <h2>Order Acceptance</h2>
        <p>An order is confirmed only after verified payment confirmation from our payment provider. We reserve the right to cancel and fully refund any order due to inventory unavailability, pricing errors, or suspected fraud.</p>
        <h2>Contact</h2>
        <p>Questions about these terms may be sent to <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>.</p>
      </article>
    </StoreShell>
  );
}
