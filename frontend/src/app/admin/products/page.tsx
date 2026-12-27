'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, RefreshCw, Trash2, Globe, Check, EyeOff, AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { apiFetch } from '@/lib/api';
import { formatMoney } from '@/lib/currency';

interface AdminProductRow {
  id: string;
  title: string;
  slug: string;
  status: 'draft' | 'published' | 'archived';
  selling_price: number;
  cost_price: number;
  supplier_source: string;
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [syncMsg, setSyncMsg] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const supabase = createClient();
      const { data, error: dbErr } = await supabase
        .from('products')
        .select('id, title, slug, status, selling_price, cost_price, supplier_source')
        .order('created_at', { ascending: false })
        .limit(200);
      if (dbErr) throw dbErr;
      setProducts((data as AdminProductRow[]) || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load products from Supabase.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const toggleStatus = async (p: AdminProductRow) => {
    const next = p.status === 'published' ? 'draft' : 'published';
    const supabase = createClient();
    const { error: upErr } = await supabase
      .from('products')
      .update({
        status: next,
        ...(next === 'published' ? { published_at: new Date().toISOString() } : {}),
      })
      .eq('id', p.id);
    if (upErr) setError(upErr.message);
    else load();
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this product permanently?')) return;
    const supabase = createClient();
    const { error: delErr } = await supabase.from('products').delete().eq('id', id);
    if (delErr) setError(delErr.message);
    else load();
  };

  const syncInventory = async () => {
    setSyncMsg('Syncing CJ inventory via backend API...');
    try {
      const res = await apiFetch('/api/cj/sync', { method: 'POST', body: '{}' });
      const data = await res.json();
      setSyncMsg(res.ok ? `Synced ${data.syncedCount} CJ variant(s).` : data.error || 'Sync failed');
      load();
    } catch {
      setSyncMsg('CJ sync requires NEXT_PUBLIC_API_URL pointing to your deployed Express backend.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold">Products (Supabase)</h1>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={syncInventory} className="btn-outline text-xs py-2 px-4">
            <RefreshCw className="h-3.5 w-3.5" /> Sync CJ Stock
          </button>
          <Link href="/admin/cj-importer" className="btn-outline text-xs py-2 px-4">
            <Globe className="h-3.5 w-3.5" /> Import CJ
          </Link>
          <Link href="/admin/products/add" className="btn-primary text-xs py-2 px-4">
            <Plus className="h-3.5 w-3.5" /> Add Product
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}
      {syncMsg && (
        <div className="rounded-xl bg-brand-surface border border-brand-border px-4 py-2.5 text-xs font-medium text-brand-ink">
          {syncMsg}
        </div>
      )}

      <div className="rounded-3xl border border-brand-border bg-white p-5 overflow-x-auto">
        {loading ? (
          <p className="py-8 text-center text-sm text-brand-muted">Loading from Supabase...</p>
        ) : products.length === 0 ? (
          <p className="py-10 text-center text-sm text-brand-muted">
            No products in Supabase yet. Add one manually or import from CJdropshipping.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-brand-border text-xs uppercase text-brand-muted">
                <th className="py-2 pr-4">Title</th>
                <th className="py-2 pr-4">Source</th>
                <th className="py-2 pr-4">Cost</th>
                <th className="py-2 pr-4">Price</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border/50">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4 font-medium">{p.title}</td>
                  <td className="py-3 pr-4 text-xs uppercase text-brand-muted">{p.supplier_source}</td>
                  <td className="py-3 pr-4 text-xs">{formatMoney(Number(p.cost_price), 'USD')}</td>
                  <td className="py-3 pr-4 font-semibold">{formatMoney(Number(p.selling_price), 'USD')}</td>
                  <td className="py-3 pr-4">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${p.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-brand-surface text-brand-muted'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="py-3 text-right space-x-2 whitespace-nowrap">
                    <button type="button" onClick={() => toggleStatus(p)} className="inline-flex items-center gap-1 rounded-full border border-brand-border px-3 py-1 text-xs font-medium hover:border-brand-ink">
                      {p.status === 'published' ? <><EyeOff className="h-3 w-3" /> Unpublish</> : <><Check className="h-3 w-3" /> Publish</>}
                    </button>
                    <button type="button" onClick={() => remove(p.id)} className="rounded-full p-1.5 text-rose-600 hover:bg-rose-50" aria-label="Delete">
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
