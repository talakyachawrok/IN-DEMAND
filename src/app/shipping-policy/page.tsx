import React from 'react';
import { StoreShell } from '@/frontend/components/layout/StoreShell';
import { BRAND } from '@/lib/constants';

export default function ShippingPolicyPage() {
  return (
    <StoreShell>
      <article className="container-app py-14 max-w-3xl prose prose-sm prose-slate">
        <h1 className="font-display text-3xl font-extrabold text-brand-ink">Shipping Policy</h1>
        <p><strong>{BRAND.name}</strong> ships orders internationally to the United States, United Arab Emirates, Saudi Arabia, United Kingdom, Canada, and additional supported markets.</p>
        <h2>Order Processing</h2>
        <p>Orders are queued for processing only after verified payment confirmation. Standard processing takes 1–3 business days before supplier dispatch.</p>
        <h2>Shipping Methods & Estimated Delivery</h2>
        <p>Shipping methods, rates, and estimated transit windows vary by destination country and item weight. Final available options are displayed at checkout. Delivery estimates are provided by carriers and are not guaranteed arrival dates.</p>
        <h2>Order Tracking</h2>
        <p>Once a tracking number is issued by the carrier, you can monitor verified shipment updates on our Track Order page using your order number and checkout email.</p>
        <h2>Customs, Duties & Taxes</h2>
        <p>International shipments may be subject to import duties, VAT, or customs clearance fees assessed by your destination country. Any applicable checkout taxes are explicitly listed before payment confirmation.</p>
      </article>
    </StoreShell>
  );
}
