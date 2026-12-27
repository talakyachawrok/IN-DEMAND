'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { slugify } from '@/lib/utils';
import { ProductImageUpload } from '@/components/admin/ProductImageUpload';
import { Category } from '@/types';

export default function AddProductPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState({
    title: '',
    short_description: '',
    description: '',
    category_id: '',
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

  useEffect(() => {
    try {
      const supabase = createClient();
      supabase
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true })
        .then(({ data }) => {
          if (data) setCategories(data as Category[]);
        });
    } catch {
      // ignore before env config
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const supabase = createClient();
      const slug = `${slugify(form.title)}-${Date.now().toString(36).slice(-4)}`;

      const { data: product, error: prodErr } = await supabase
        .from('products')
        .insert({
          title: form.title,
          slug,
          short_description: form.short_description || null,
          description: form.description || null,
          category_id: form.category_id || null,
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
          supplier_source: 'manual',
          published_at: form.status === 'published' ? new Date().toISOString() : null,
        })
        .select('id')
        .single();

      if (prodErr || !product) throw prodErr || new Error('Insert failed');

      if (form.imageUrl) {
        await supabase.from('product_images').insert({
          product_id: product.id,
          url: form.imageUrl,
          alt_text: form.title,
          sort_order: 0,
          is_primary: true,
        });
      }

      router.push('/admin/products');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save product — confirm admin_users RLS and executed migrations.'
      );
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">Add Product (Supabase)</h1>
        <Link href="/admin/products" className="btn-outline text-xs py-2 px-4">← Back</Link>
      </div>
      <form onSubmit={handleSubmit} className="rounded-3xl border border-brand-border bg-white p-6 space-y-4">
        <div><label className="eyebrow">Product Title</label><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field mt-1.5" /></div>
        <div>
          <label className="eyebrow">Category</label>
          <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="input-field mt-1.5">
            <option value="">Select category (optional)</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div><label className="eyebrow">Short Description</label><input value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} className="input-field mt-1.5" /></div>
        <div><label className="eyebrow">Full Description</label><textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field mt-1.5" /></div>
        <div className="space-y-2">
          <label className="eyebrow">Product Image URL or Supabase Storage Upload</label>
          <input type="url" placeholder="https://..." value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className="input-field mt-1" />
          <ProductImageUpload onUploaded={(url) => setForm((f) => ({ ...f, imageUrl: url }))} />
        </div>
        <div className="grid gap-3 sm:grid-cols-4">
          <div><label className="eyebrow">Cost ($)</label><input type="number" step="0.01" value={form.cost_price} onChange={(e) => setForm({ ...form, cost_price: Number(e.target.value) })} className="input-field mt-1.5" /></div>
          <div><label className="eyebrow">Ship Est. ($)</label><input type="number" step="0.01" value={form.shipping_estimate_cost} onChange={(e) => setForm({ ...form, shipping_estimate_cost: Number(e.target.value) })} className="input-field mt-1.5" /></div>
          <div><label className="eyebrow">Sell Price ($)</label><input required type="number" step="0.01" value={form.selling_price} onChange={(e) => setForm({ ...form, selling_price: Number(e.target.value) })} className="input-field mt-1.5" /></div>
          <div><label className="eyebrow">Compare At ($)</label><input type="number" step="0.01" value={form.compare_at_price} onChange={(e) => setForm({ ...form, compare_at_price: Number(e.target.value) })} className="input-field mt-1.5" /></div>
        </div>
        <div className="flex flex-wrap gap-4 text-xs font-medium pt-2">
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.is_trending} onChange={(e) => setForm({ ...form, is_trending: e.target.checked })} /> Trending</label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.is_best_seller} onChange={(e) => setForm({ ...form, is_best_seller: e.target.checked })} /> Best Seller</label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.is_new_arrival} onChange={(e) => setForm({ ...form, is_new_arrival: e.target.checked })} /> New Arrival</label>
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'draft' | 'published' })} className="input-field w-auto py-1.5">
            <option value="draft">Save as Draft</option>
            <option value="published">Publish Immediately</option>
          </select>
        </div>
        {error && <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-800"><AlertCircle className="h-4 w-4 shrink-0" />{error}</div>}
        <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving to Supabase...' : 'Create Product'}</button>
      </form>
    </div>
  );
}
