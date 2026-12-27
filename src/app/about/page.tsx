import React from 'react';
import Link from 'next/link';
import { StoreShell } from '@/frontend/components/layout/StoreShell';
import { BRAND } from '@/lib/constants';
import { Globe, ShieldCheck, Sparkles, Truck } from 'lucide-react';

export default function AboutPage() {
  return (
    <StoreShell>
      <div className="container-app py-16 max-w-4xl space-y-10">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-blue">About {BRAND.name}</p>
          <h1 className="mt-2 font-display text-4xl font-extrabold">{BRAND.tagline}</h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600">
            IN DEMAND is an international general ecommerce store focused on bringing innovative,
            trending, and genuinely useful lifestyle products to customers across the United Arab Emirates,
            Saudi Arabia, United States, United Kingdom, Canada, and supported global markets.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {[
            { icon: Sparkles, title: 'Curated Demand', desc: 'We review product quality, supplier availability, and real utility before publishing any item.' },
            { icon: Globe, title: 'Global Access', desc: 'Multi-currency browsing across USD, AED, SAR, GBP, INR, and CAD with transparent checkout settlement.' },
            { icon: Truck, title: 'Verified Fulfillment', desc: 'Direct supplier integration with verified carrier tracking numbers — never invented delivery dates.' },
            { icon: ShieldCheck, title: 'Security First', desc: 'Payments verified server-side via signed webhooks with zero raw card storage.' },
          ].map((c) => (
            <div key={c.title} className="rounded-2xl border border-gray-100 bg-brand-surface p-6">
              <c.icon className="h-6 w-6 text-brand-blue mb-3" />
              <h2 className="font-display text-lg font-bold">{c.title}</h2>
              <p className="mt-1 text-sm text-gray-600">{c.desc}</p>
            </div>
          ))}
        </div>
        <div className="flex gap-3">
          <Link href="/shop" className="btn-primary">Shop All Products</Link>
          <Link href="/contact" className="btn-outline">Contact Us</Link>
        </div>
      </div>
    </StoreShell>
  );
}
