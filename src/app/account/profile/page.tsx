'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { StoreShell } from '@/frontend/components/layout/StoreShell';
import { createClient } from '@/lib/supabase/client';
import { SUPPORTED_CURRENCIES } from '@/lib/constants';

export default function AccountProfilePage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    try {
      const supabase = createClient();
      supabase.auth.getUser().then(async ({ data: { user } }) => {
        if (!user) { router.push('/login?next=/account/profile'); return; }
        setEmail(user.email || '');
        const { data } = await supabase.from('customer_profiles').select('*').eq('id', user.id).maybeSingle();
        if (data) {
          setFullName(data.full_name || '');
          setPhone(data.phone || '');
          setCurrency(data.preferred_currency || 'USD');
        }
      });
    } catch {
      setMsg('Supabase is not configured yet.');
    }
  }, [router]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase
      .from('customer_profiles')
      .update({ full_name: fullName, phone, preferred_currency: currency })
      .eq('id', user.id);
    setMsg(error ? error.message : 'Profile saved successfully.');
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  return (
    <StoreShell>
      <div className="container-app py-12 max-w-xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-3xl font-extrabold">Profile Settings</h1>
          <Link href="/account" className="btn-outline text-xs">← Account</Link>
        </div>
        <form onSubmit={handleSave} className="rounded-3xl border border-gray-100 bg-white p-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-gray-700">Email</label>
            <input disabled value={email} className="input-field mt-1 bg-gray-50" />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-700">Full Name</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field mt-1" />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-700">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field mt-1" />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-700">Preferred Display Currency</label>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="input-field mt-1">
              {SUPPORTED_CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} — {c.name}</option>)}
            </select>
          </div>
          {msg && <p className="text-xs font-medium text-brand-blue">{msg}</p>}
          <div className="flex justify-between pt-2">
            <button type="submit" className="btn-primary">Save Profile</button>
            <button type="button" onClick={handleSignOut} className="btn-outline text-rose-600 border-rose-200 hover:bg-rose-50">Sign Out</button>
          </div>
        </form>
      </div>
    </StoreShell>
  );
}
