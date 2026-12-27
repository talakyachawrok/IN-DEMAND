'use client';

import { apiFetch } from '@/lib/api';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, RefreshCw, Trash2, Globe, Check, EyeOff } from 'lucide-react';
import { formatMoney } from '@/lib/currency';

interface AdminProductRow {
  id: string;
  title: string;
  slug: string;
  status: 'draft' | 'published' | 'archived';
  selling_price: number;
  cost_price: number;
  supplier_source: string;
  cj_mapping?: { cj_pid: string } | Array<{ cj_pid: string }> | null;
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncMsg, setSyncMsg] = useState('');

  const load = () => {
    setLoading(true);
    apiFetch('/api/admin/products')
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const toggleStatus = async (p: AdminProductRow) => {
    const next = p.status === 'published' ? 'draft' : 'published';
    await apiFetch(`/api/admin/products/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: next }),
    });
    load();
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this product?')) return;
    await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    load();
  };

  const syncInventory = async () => {
    setSyncMsg('Syncing CJ inventory...');
    const res = await apiFetch('/api/cj/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const data = await res.json();
    setSyncMsg(res.ok ? `Synced ${data.syncedCount} CJ variant(s).` : data.error || 'Sync failed');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold">Products</h1>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={syncInventory} className="btn-outline text-xs"><RefreshCw className="h-3.5 w-3.5" /> Sync CJ Stock</button>
          <Link href="/admin/cj-importer" className="btn-outline text-xs"><Globe className="h-3.5 w-3.5" /> Import CJ</Link>
          <Link href="/admin/products/add" className="btn-primary text-xs"><Plus className="h-3.5 w-3.5" /> Add Product</Link>
        </div>
      </div>

      {syncMsg && <div className="rounded-xl bg-brand-blue-light px-4 py-2.5 text-xs font-semibold text-brand-blue">{syncMsg}</div>}

      <div className="rounded-3xl border border-gray-100 bg-white p-5 overflow-x-auto">
        {loading ? (
          <p className="py-8 text-center text-sm text-gray-400">Loading products...</p>
        ) : products.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-500">No products yet. Add one manually or import from CJdropshipping.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-xs uppercase text-gray-400">
                <th className="py-2 pr-4">Title</th>
                <th className="py-2 pr-4">Source</th>
                <th className="py-2 pr-4">Cost</th>
                <th className="py-2 pr-4">Price</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4 font-semibold">{p.title}</td>
                  <td className="py-3 pr-4 text-xs uppercase text-gray-500">{p.supplier_source}</td>
                  <td className="py-3 pr-4 text-xs">{formatMoney(Number(p.cost_price), 'USD')}</td>
                  <td className="py-3 pr-4 font-bold">{formatMoney(Number(p.selling_price), 'USD')}</td>
                  <td className="py-3 pr-4">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${p.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="py-3 text-right space-x-2 whitespace-nowrap">
                    <button type="button" onClick={() => toggleStatus(p)} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold hover:bg-gray-50">
                      {p.status === 'published' ? <><EyeOff className="h-3 w-3" /> Unpublish</> : <><Check className="h-3 w-3" /> Publish</>}
                    </button>
                    <button type="button" onClick={() => remove(p.id)} className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
