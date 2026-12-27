'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, AlertCircle } from 'lucide-react';
import { StoreShell } from '@/components/layout/StoreShell';
import { createClient } from '@/lib/supabase/client';
import { getAuthCallbackUrl, sanitizeNextPath } from '@/lib/site-url';

function LoginInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = sanitizeNextPath(sp.get('next'), '/account');
  const callbackError = sp.get('error');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(
    callbackError === 'auth_callback_failed'
      ? 'The confirmation or reset link is invalid or has expired. Please request a new one.'
      : ''
  );
  const [resetSent, setResetSent] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const supabase = createClient();
      const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
      if (authErr) throw authErr;
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!email) { setError('Enter your email above first.'); return; }
    try {
      const supabase = createClient();
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: getAuthCallbackUrl('/reset-password'),
      });
      if (resetErr) throw resetErr;
      setResetSent(true);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed');
    }
  };

  return (
    <div className="container-app py-16 max-w-md">
      <div className="rounded-3xl border border-gray-100 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-blue-light text-brand-blue">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="font-display text-2xl font-extrabold">Sign In</h1>
          <p className="mt-1 text-xs text-gray-500">Access your IN DEMAND orders, wishlist & profile.</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-gray-700">Email</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field mt-1" />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-700">Password</label>
            <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field mt-1" />
          </div>
          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </div>
          )}
          {resetSent && (
            <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-700">Password reset link sent to your email.</p>
          )}
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-xs">
          <button type="button" onClick={handleReset} className="text-gray-500 hover:text-brand-blue">Forgot password?</button>
          <Link href="/register" className="font-semibold text-brand-blue hover:underline">Create account</Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <StoreShell>
      <Suspense fallback={<div className="py-20 text-center text-sm text-gray-500">Loading...</div>}>
        <LoginInner />
      </Suspense>
    </StoreShell>
  );
}
