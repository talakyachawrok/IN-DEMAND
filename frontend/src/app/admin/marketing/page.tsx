'use client';

import { apiFetch } from '@/lib/api';

import React, { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';

export default function AdminMarketingPage() {
  const [coupons, setCoupons] = useState<Array<{
    id: string;
    code: string;
    discount_type: string;
    discount_value: number;
    min_order_value: number;
    usage_count: number;
    is_active: boolean;
  }>>([]);
  const [code, setCode] = useState('');
  const [type, setType] = useState<'percentage' | 'fixed'>('percentage');
  const [value, setValue] = useState(10);
  const [minOrder, setMinOrder] = useState(0);

  const load = () => apiFetch('/api/admin/coupons').then((r) => r.json()).then((d) => setCoupons(d.coupons || []));
  useEffect(() => { load(); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/admin/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: code.toUpperCase(), discount_type: type, discount_value: Number(value), min_order_value: Number(minOrder) }),
    });
    if (res.ok) { setCode(''); load(); }
  };

  const del = async (id: string) => {
    await apiFetch(`/api/admin/coupons?id=${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-extrabold">Marketing & Coupons</h1>
      <form onSubmit={create} className="rounded-3xl border border-gray-100 bg-white p-5 grid gap-3 sm:grid-cols-5">
        <input required placeholder="CODE (e.g. WELCOME10)" value={code} onChange={(e) => setCode(e.target.value)} className="input-field uppercase" />
        <select value={type} onChange={(e) => setType(e.target.value as 'percentage' | 'fixed')} className="input-field">
          <option value="percentage">% Off</option>
          <option value="fixed">Fixed $ Off</option>
        </select>
        <input required type="number" step="0.01" value={value} onChange={(e) => setValue(Number(e.target.value))} placeholder="Value" className="input-field" />
        <input type="number" step="0.01" value={minOrder} onChange={(e) => setMinOrder(Number(e.target.value))} placeholder="Min Order ($)" className="input-field" />
        <button type="submit" className="btn-primary"><Plus className="h-4 w-4" /> Create</button>
      </form>
      <div className="rounded-3xl border border-gray-100 bg-white p-5 overflow-x-auto">
        {coupons.length === 0 ? <p className="text-sm text-gray-400">No coupons created yet.</p> : (
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-gray-100 text-xs uppercase text-gray-400"><th className="py-2 pr-4">Code</th><th className="py-2 pr-4">Discount</th><th className="py-2 pr-4">Min Order</th><th className="py-2 pr-4">Used</th><th className="py-2 text-right">Action</th></tr></thead>
            <tbody className="divide-y divide-gray-50">
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 pr-4 font-mono font-bold text-brand-blue">{c.code}</td>
                  <td className="py-3 pr-4">{c.discount_type === 'percentage' ? `${c.discount_value}%` : `$${c.discount_value}`}</td>
                  <td className="py-3 pr-4">${c.min_order_value}</td>
                  <td className="py-3 pr-4">{c.usage_count}</td>
                  <td className="py-3 text-right"><button type="button" onClick={() => del(c.id)} className="text-rose-500 hover:bg-rose-50 p-1.5 rounded-lg"><Trash2 className="h-4 w-4" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
