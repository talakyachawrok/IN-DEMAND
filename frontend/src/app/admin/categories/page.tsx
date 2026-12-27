'use client';

import { apiFetch } from '@/lib/api';

import React, { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { Category } from '@/types';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');

  const load = () => apiFetch('/api/admin/categories').then((r) => r.json()).then((d) => setCategories(d.categories || []));
  useEffect(() => { load(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description: desc, sort_order: categories.length + 1 }),
    });
    if (res.ok) { setName(''); setDesc(''); load(); }
  };

  const del = async (id: string) => {
    if (!confirm('Delete category?')) return;
    await apiFetch(`/api/admin/categories?id=${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-extrabold">Categories</h1>
      <form onSubmit={add} className="rounded-3xl border border-gray-100 bg-white p-5 flex flex-col sm:flex-row gap-3">
        <input required placeholder="Category Name" value={name} onChange={(e) => setName(e.target.value)} className="input-field" />
        <input placeholder="Description" value={desc} onChange={(e) => setDesc(e.target.value)} className="input-field" />
        <button type="submit" className="btn-primary shrink-0"><Plus className="h-4 w-4" /> Add</button>
      </form>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <div key={c.id} className="flex items-start justify-between rounded-2xl border border-gray-100 bg-white p-4">
            <div>
              <h3 className="font-display font-bold text-sm">{c.name}</h3>
              <p className="text-xs text-gray-400 font-mono">/{c.slug}</p>
            </div>
            <button type="button" onClick={() => del(c.id)} className="text-gray-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
