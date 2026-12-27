'use client';

import { apiFetch } from '@/lib/api';

import React, { useEffect, useState } from 'react';
import { formatMoney } from '@/lib/currency';
import { formatDateTime } from '@/lib/utils';

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<Array<{
    id: string;
    provider: string;
    provider_payment_id: string | null;
    status: string;
    amount: number;
    currency: string;
    gateway_fee: number;
    verified_via_webhook: boolean;
    created_at: string;
    order?: { order_number: string; customer_email: string };
  }>>([]);

  useEffect(() => {
    apiFetch('/api/admin/payments').then((r) => r.json()).then((d) => setPayments(d.payments || []));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Payments & Reconciliation</h1>
        <p className="text-sm text-gray-500 mt-0.5">All transactions are verified through signed webhooks — never frontend success callbacks.</p>
      </div>
      <div className="rounded-3xl border border-gray-100 bg-white p-6 overflow-x-auto">
        {payments.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-400">No payment transactions recorded yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-xs uppercase text-gray-400">
                <th className="py-2 pr-4">Order</th>
                <th className="py-2 pr-4">Provider</th>
                <th className="py-2 pr-4">Payment ID</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Webhook Verified</th>
                <th className="py-2 pr-4">Fee</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4 font-mono text-xs font-bold">{p.order?.order_number || '—'}</td>
                  <td className="py-3 pr-4 uppercase text-xs font-semibold">{p.provider}</td>
                  <td className="py-3 pr-4 font-mono text-xs">{p.provider_payment_id || 'Pending'}</td>
                  <td className="py-3 pr-4 uppercase text-xs font-bold">{p.status}</td>
                  <td className="py-3 pr-4 text-xs">{p.verified_via_webhook ? 'Yes' : 'No'}</td>
                  <td className="py-3 pr-4 text-xs">{formatMoney(Number(p.gateway_fee || 0), 'USD')}</td>
                  <td className="py-3 text-right font-bold">{formatMoney(Number(p.amount), p.currency)}<div className="text-[10px] text-gray-400">{formatDateTime(p.created_at)}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
