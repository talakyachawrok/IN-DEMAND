'use client';

import { apiFetch } from '@/lib/api';

import React, { useEffect, useState } from 'react';
import { Search, Send, RefreshCw, AlertCircle } from 'lucide-react';
import { OrderRecord, OrderStatus } from '@/types';
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from '@/lib/constants';
import { formatMoney } from '@/lib/currency';
import { formatDateTime } from '@/lib/utils';

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (q) qs.set('q', q);
    if (statusFilter) qs.set('status', statusFilter);
    apiFetch(`/api/admin/orders?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => setOrders(d.orders || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [statusFilter]);

  const fulfillCJ = async (id: string, action: 'submit' | 'sync') => {
    setMsg(action === 'submit' ? 'Submitting paid order to CJdropshipping...' : 'Syncing CJ status...');
    const res = await apiFetch(`/api/admin/orders/${id}/fulfill`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    setMsg(res.ok ? (data.cjOrderId ? `Submitted! CJ Order ID: ${data.cjOrderId}` : 'CJ status synchronized.') : `Error: ${data.error}`);
    load();
  };

  const updateStatus = async (id: string, nextStatus: OrderStatus) => {
    await apiFetch(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_status: nextStatus }),
    });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold">Order Management</h1>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} placeholder="Search order/email..." className="input-field pl-9 py-2 text-xs w-52" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field py-2 text-xs w-auto">
            <option value="">All Statuses</option>
            {Object.entries(ORDER_STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <button type="button" onClick={load} className="btn-outline py-2 text-xs">Filter</button>
        </div>
      </div>

      {msg && <div className="rounded-xl bg-brand-blue-light px-4 py-2.5 text-xs font-semibold text-brand-blue flex items-center gap-2"><AlertCircle className="h-4 w-4" />{msg}</div>}

      <div className="space-y-4">
        {loading ? (
          <p className="py-12 text-center text-sm text-gray-400">Loading orders...</p>
        ) : orders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-gray-200 bg-white p-12 text-center text-sm text-gray-500">
            No orders found. Paid customer orders will appear here with fulfillment controls.
          </div>
        ) : (
          orders.map((o) => (
            <div key={o.id} className="rounded-2xl border border-gray-100 bg-white p-5 space-y-3 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-mono font-bold text-sm">{o.order_number}</span>
                  <span className="ml-3 text-xs text-gray-500">{formatDateTime(o.created_at)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${PAYMENT_STATUS_META[o.payment_status]?.color || 'bg-gray-100'}`}>
                    Pay: {PAYMENT_STATUS_META[o.payment_status]?.label || o.payment_status}
                  </span>
                  <select value={o.order_status} onChange={(e) => updateStatus(o.id, e.target.value as OrderStatus)} className="rounded-lg border border-gray-200 px-2 py-1 text-xs font-semibold">
                    {Object.entries(ORDER_STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 text-xs text-gray-600 sm:grid-cols-4 border-t border-gray-100 pt-3">
                <div><span className="text-gray-400">Customer</span><p className="font-semibold text-brand-ink">{o.customer_name}</p><p>{o.customer_email}</p></div>
                <div><span className="text-gray-400">Destination</span><p className="font-semibold text-brand-ink">{o.shipping_address?.city}, {o.shipping_country_code}</p></div>
                <div><span className="text-gray-400">Revenue / Net Profit</span><p className="font-bold text-brand-ink">{formatMoney(Number(o.total_amount), 'USD')} / <span className="text-emerald-600">{formatMoney(Number(o.estimated_net_profit), 'USD')}</span></p></div>
                <div><span className="text-gray-400">CJ Fulfillment</span><p className="font-mono font-semibold">{o.cj_order_id || o.fulfillment_status}</p></div>
              </div>

              {o.cj_error_message && (
                <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 font-medium">
                  CJ Error: {o.cj_error_message}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                {o.payment_status === 'paid' && !o.cj_order_id && (
                  <button type="button" onClick={() => fulfillCJ(o.id, 'submit')} className="btn-primary py-1.5 px-3 text-xs">
                    <Send className="h-3.5 w-3.5" /> Submit Paid Order to CJ
                  </button>
                )}
                {o.cj_order_id && (
                  <button type="button" onClick={() => fulfillCJ(o.id, 'sync')} className="btn-outline py-1.5 px-3 text-xs">
                    <RefreshCw className="h-3.5 w-3.5" /> Sync CJ Status & Tracking
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
