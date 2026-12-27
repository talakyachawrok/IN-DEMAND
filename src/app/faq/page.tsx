import React from 'react';
import Link from 'next/link';
import { StoreShell } from '@/frontend/components/layout/StoreShell';
import { STORE_FAQS } from '@/lib/constants';

export default function FaqPage() {
  return (
    <StoreShell>
      <div className="container-app py-14 max-w-3xl space-y-8">
        <div className="text-center">
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Frequently Asked Questions</h1>
          <p className="mt-2 text-sm text-gray-600">Answers about shipping, international currencies, security, and returns.</p>
        </div>
        <div className="space-y-4">
          {STORE_FAQS.map((item, idx) => (
            <div key={idx} className="rounded-2xl border border-gray-100 bg-white p-6">
              <span className="text-[11px] font-bold uppercase tracking-wider text-brand-blue">{item.category}</span>
              <h2 className="mt-1 font-display text-lg font-bold text-brand-ink">{item.question}</h2>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">{item.answer}</p>
            </div>
          ))}
        </div>
        <div className="rounded-2xl bg-brand-surface p-6 text-center">
          <p className="text-sm text-gray-700 font-medium">Still have a question?</p>
          <Link href="/contact" className="btn-primary mt-3">Contact Support</Link>
        </div>
      </div>
    </StoreShell>
  );
}
