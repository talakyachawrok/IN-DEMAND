'use client';

import { apiFetch } from '@/lib/api';

import React, { useState } from 'react';
import { Mail, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { StoreShell } from '@/components/layout/StoreShell';
import { BRAND } from '@/lib/constants';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', order_number: '', subject: '', message: '' });
  const [state, setState] = useState<{ status: 'idle' | 'sending' | 'ok' | 'err'; msg?: string }>({ status: 'idle' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState({ status: 'sending' });
    const res = await apiFetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setState({ status: 'err', msg: data.error || 'Could not submit inquiry.' });
      return;
    }
    setState({ status: 'ok', msg: `Ticket ${data.ticketNumber} created! Our team will respond shortly.` });
    setForm({ name: '', email: '', order_number: '', subject: '', message: '' });
  };

  return (
    <StoreShell>
      <div className="container-app py-14 max-w-3xl">
        <div className="text-center mb-10">
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Contact Support</h1>
          <p className="mt-2 text-sm text-gray-600">
            Questions about an order, shipping, or product? Reach us below or email{' '}
            <a href={`mailto:${BRAND.supportEmail}`} className="text-brand-blue font-semibold">{BRAND.supportEmail}</a>.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="rounded-3xl border border-gray-100 bg-brand-surface p-6 sm:p-8 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-gray-700">Full Name</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field mt-1" />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-700">Email Address</label>
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field mt-1" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-gray-700">Order Number (optional)</label>
              <input placeholder="IND-..." value={form.order_number} onChange={(e) => setForm({ ...form, order_number: e.target.value })} className="input-field mt-1" />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-700">Subject</label>
              <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="input-field mt-1" />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-700">Message</label>
            <textarea required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input-field mt-1" />
          </div>
          <button type="submit" disabled={state.status === 'sending'} className="btn-primary w-full py-3">
            <Send className="h-4 w-4" /> {state.status === 'sending' ? 'Sending...' : 'Submit Support Request'}
          </button>
          {state.msg && (
            <div className={`flex items-center gap-2 rounded-xl p-3 text-xs font-medium ${state.status === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
              {state.status === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
              {state.msg}
            </div>
          )}
        </form>
        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-gray-500">
          <Mail className="h-3.5 w-3.5" /> Direct Email: {BRAND.supportEmail}
        </div>
      </div>
    </StoreShell>
  );
}
