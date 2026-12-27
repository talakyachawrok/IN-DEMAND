'use client';

import { apiFetch } from '@/lib/api';

import React, { useEffect, useState } from 'react';
import { formatDate } from '@/lib/utils';

export default function AdminCustomersPage() {
  const [data, setData] = useState<{
    customers: Array<{ id: string; email: string; full_name: string | null; preferred_currency: string; created_at: string }>;
    tickets: Array<{ id: string; ticket_number: string; name: string; email: string; subject: string; status: string; created_at: string }>;
    subscribers: Array<{ id: string; email: string; created_at: string }>;
  }>({ customers: [], tickets: [], subscribers: [] });

  useEffect(() => {
    apiFetch('/api/admin/customers').then((r) => r.json()).then(setData).catch(() => undefined);
  }, []);

  return (
    <div className="space-y-8">
      <h1 className="font-display text-2xl font-extrabold">Customers, Support & Subscribers</h1>

      <section className="rounded-3xl border border-gray-100 bg-white p-6 overflow-x-auto">
        <h2 className="font-display text-lg font-bold mb-4">Registered Customers ({data.customers.length})</h2>
        {data.customers.length === 0 ? <p className="text-sm text-gray-400">No customers registered yet.</p> : (
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-gray-100 text-xs uppercase text-gray-400"><th className="py-2 pr-4">Name</th><th className="py-2 pr-4">Email</th><th className="py-2 pr-4">Currency</th><th className="py-2">Joined</th></tr></thead>
            <tbody className="divide-y divide-gray-50">
              {data.customers.map((c) => <tr key={c.id}><td className="py-2.5 pr-4 font-semibold">{c.full_name || '—'}</td><td className="py-2.5 pr-4">{c.email}</td><td className="py-2.5 pr-4">{c.preferred_currency}</td><td className="py-2.5 text-xs text-gray-500">{formatDate(c.created_at)}</td></tr>)}
            </tbody>
          </table>
        )}
      </section>

      <section className="rounded-3xl border border-gray-100 bg-white p-6 overflow-x-auto">
        <h2 className="font-display text-lg font-bold mb-4">Support Tickets ({data.tickets.length})</h2>
        {data.tickets.length === 0 ? <p className="text-sm text-gray-400">No support inquiries yet.</p> : (
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-gray-100 text-xs uppercase text-gray-400"><th className="py-2 pr-4">Ticket</th><th className="py-2 pr-4">From</th><th className="py-2 pr-4">Subject</th><th className="py-2">Status</th></tr></thead>
            <tbody className="divide-y divide-gray-50">
              {data.tickets.map((t) => <tr key={t.id}><td className="py-2.5 pr-4 font-mono text-xs font-bold">{t.ticket_number}</td><td className="py-2.5 pr-4">{t.name} ({t.email})</td><td className="py-2.5 pr-4">{t.subject}</td><td className="py-2.5 uppercase text-xs font-bold text-brand-blue">{t.status}</td></tr>)}
            </tbody>
          </table>
        )}
      </section>

      <section className="rounded-3xl border border-gray-100 bg-white p-6">
        <h2 className="font-display text-lg font-bold mb-3">Newsletter Subscribers ({data.subscribers.length})</h2>
        <div className="flex flex-wrap gap-2">
          {data.subscribers.length === 0 ? <p className="text-sm text-gray-400">No subscribers yet.</p> : data.subscribers.map((s) => (
            <span key={s.id} className="rounded-full bg-brand-surface px-3 py-1 text-xs font-medium">{s.email}</span>
          ))}
        </div>
      </section>
    </div>
  );
}
