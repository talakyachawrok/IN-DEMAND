'use client';

import { apiFetch } from '@/lib/api';

import React, { useEffect, useState } from 'react';
import { formatMoney } from '@/lib/currency';
import { formatDateTime } from '@/lib/utils';

export default function AdminRefundsPage() {
  const [refunds, setRefunds] = useState<Array<{
    id: string;
    provider: string;
    provider_refund_id: string | null;
    amount: number;
    currency: string;
    reason: string | null;
    status: string;
    created_at: string;
    order?: { order_number: string };
  }>>([]);
  const [orderId, setOrderId] = useState('');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => apiFetch('/api/admin/refunds').then((r) => r.json()).then((d) => setRefunds(d.refunds || []));
  useEffect(() => { load(); }, []);

  const submitRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('Processing refund via gateway...');
    const res = await apiFetch('/api/admin/refunds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_id: orderId, amount: Number(amount), reason }),
    });
    const data = await res.json();
    setMsg(res.ok ? 'Refund processed and logged.' : `Error: ${data.error}`);
    if (res.ok) { setOrderId(''); setAmount(''); setReason(''); load(); }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-extrabold">Refunds</h1>
      <form onSubmit={submitRefund} className="rounded-3xl border border-gray-100 bg-white p-6 space-y-4 max-w-2xl">
        <h2 className="font-display text-base font-bold">Issue Gateway Refund</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input required placeholder="Order UUID" value={orderId} onChange={(e) => setOrderId(e.target.value)} className="input-field" />
          <input required type="number" step="0.01" placeholder="Refund Amount" value={amount} onChange={(e) => setAmount(e.target.value)} className="input-field" />
        </div>
        <input required placeholder="Reason for refund" value={reason} onChange={(e) => setReason(e.target.value)} className="input-field" />
        <button type="submit" className="btn-dark text-xs">Process Refund</button>
        {msg && <p className="text-xs font-medium text-brand-blue">{msg}</p>}
      </form>

      <div className="rounded-3xl border border-gray-100 bg-white p-6 overflow-x-auto">
        <h2 className="font-display text-base font-bold mb-4">Refund History</h2>
        {refunds.length === 0 ? <p className="text-sm text-gray-400">No refunds issued.</p> : (
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-gray-100 text-xs uppercase text-gray-400"><th className="py-2 pr-4">Order</th><th className="py-2 pr-4">Provider</th><th className="py-2 pr-4">Amount</th><th className="py-2 pr-4">Reason</th><th className="py-2">Date</th></tr></thead>
            <tbody className="divide-y divide-gray-50">
              {refunds.map((r) => <tr key={r.id}><td className="py-2.5 pr-4 font-mono text-xs">{r.order?.order_number || '—'}</td><td className="py-2.5 pr-4 uppercase text-xs">{r.provider}</td><td className="py-2.5 pr-4 font-bold">{formatMoney(Number(r.amount), r.currency)}</td><td className="py-2.5 pr-4 text-xs">{r.reason}</td><td className="py-2.5 text-xs text-gray-500">{formatDateTime(r.created_at)}</td></tr>)}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
