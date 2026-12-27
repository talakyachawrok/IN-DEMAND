'use client';

import { apiFetch } from '@/lib/api';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';

export default function AddProductPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: '',
    short_description: '',
    description: '',
    cost_price: 0,
    shipping_estimate_cost: 0,
    ad_allowance: 0,
    selling_price: 29.99,
    compare_at_price: 39.99,
    imageUrl: '',
    tags: '',
    is_trending: false,
    is_best_seller: false,
    is_new_arrival: true,
    status: 'draft' as 'draft' | 'published',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    const res = await apiFetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: form.title,
        short_description: form.short_description,
        description: form.description,
        cost_price: Number(form.cost_price),
        shipping_estimate_cost: Number(form.shipping_estimate_cost),
        ad_allowance: Number(form.ad_allowance),
        selling_price: Number(form.selling_price),
        compare_at_price: form.compare_at_price ? Number(form.compare_at_price) : null,
        status: form.status,
        is_trending: form.is_trending,
        is_best_seller: form.is_best_seller,
        is_new_arrival: form.is_new_arrival,
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        images: form.imageUrl ? [{ url: form.imageUrl, is_primary: true }] : [],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not create product');
      setSaving(false);
      return;
    }
    router.push('/admin/products');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold">Add Product Manually</h1>
        <Link href="/admin/products" className="btn-outline text-xs">← Back</Link>
      </div>
      <form onSubmit={handleSubmit} className="rounded-3xl border border-gray-100 bg-white p-6 space-y-4">
        <div><label className="text-xs font-semibold">Product Title</label><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field mt-1" /></div>
        <div><label className="text-xs font-semibold">Short Description</label><input value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} className="input-field mt-1" /></div>
        <div><label className="text-xs font-semibold">Full Description</label><textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field mt-1" /></div>
        <div><label className="text-xs font-semibold">Primary Image URL</label><input type="url" placeholder="https://..." value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className="input-field mt-1" /></div>
        <div className="grid gap-3 sm:grid-cols-4">
          <div><label className="text-xs font-semibold">Cost ($)</label><input type="number" step="0.01" value={form.cost_price} onChange={(e) => setForm({ ...form, cost_price: Number(e.target.value) })} className="input-field mt-1" /></div>
          <div><label className="text-xs font-semibold">Ship Est. ($)</label><input type="number" step="0.01" value={form.shipping_estimate_cost} onChange={(e) => setForm({ ...form, shipping_estimate_cost: Number(e.target.value) })} className="input-field mt-1" /></div>
          <div><label className="text-xs font-semibold">Sell Price ($)</label><input required type="number" step="0.01" value={form.selling_price} onChange={(e) => setForm({ ...form, selling_price: Number(e.target.value) })} className="input-field mt-1" /></div>
          <div><label className="text-xs font-semibold">Compare At ($)</label><input type="number" step="0.01" value={form.compare_at_price} onChange={(e) => setForm({ ...form, compare_at_price: Number(e.target.value) })} className="input-field mt-1" /></div>
        </div>
        <div className="flex flex-wrap gap-4 text-xs font-semibold pt-2">
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.is_trending} onChange={(e) => setForm({ ...form, is_trending: e.target.checked })} /> Trending</label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.is_best_seller} onChange={(e) => setForm({ ...form, is_best_seller: e.target.checked })} /> Best Seller</label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.is_new_arrival} onChange={(e) => setForm({ ...form, is_new_arrival: e.target.checked })} /> New Arrival</label>
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'draft' | 'published' })} className="input-field w-auto py-1">
            <option value="draft">Save as Draft</option>
            <option value="published">Publish Immediately</option>
          </select>
        </div>
        {error && <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700"><AlertCircle className="h-4 w-4" />{error}</div>}
        <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Create Product'}</button>
      </form>
    </div>
  );
}
