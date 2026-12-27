'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { StoreShell } from '@/components/layout/StoreShell';
import { createClient } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) { setMsg({ ok: false, text: 'Password must be at least 8 characters.' }); return; }
    if (password !== confirm) { setMsg({ ok: false, text: 'Passwords do not match.' }); return; }
    setLoading(true);
    setMsg(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setMsg({ ok: true, text: 'Password updated! Redirecting...' });
      setTimeout(() => router.push('/account'), 1200);
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Password update failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <StoreShell>
      <div className="container-app py-20 max-w-md">
        <div className="rounded-3xl border border-brand-border bg-white p-8 shadow-editorial space-y-6">
          <div className="text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-brand-surface">
              <Lock className="h-5 w-5 stroke-[1.5]" />
            </div>
            <h1 className="font-display text-2xl font-semibold">Reset Password</h1>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input required minLength={8} type="password" placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" />
            <input required minLength={8} type="password" placeholder="Confirm password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="input-field" />
            {msg && (
              <div className={`flex items-center gap-2 rounded-xl p-3 text-xs ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700'}`}>
                {msg.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                {msg.text}
              </div>
            )}
            <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </StoreShell>
  );
}
