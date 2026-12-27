'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { StoreShell } from '@/components/layout/StoreShell';
import { createClient } from '@/lib/supabase/client';
import { getAuthCallbackUrl } from '@/lib/site-url';

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const supabase = createClient();
      const { error: signErr } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: getAuthCallbackUrl('/account'),
        },
      });
      if (signErr) throw signErr;
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <StoreShell>
      <div className="container-app py-16 max-w-md">
        <div className="rounded-3xl border border-gray-100 bg-white p-8 shadow-sm">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-orange-light text-brand-orange">
              <UserPlus className="h-5 w-5" />
            </div>
            <h1 className="font-display text-2xl font-extrabold">Create Account</h1>
            <p className="mt-1 text-xs text-gray-500">Track orders, save addresses & manage your wishlist.</p>
          </div>
          {done ? (
            <div className="text-center space-y-4">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
              <p className="text-sm text-gray-700">Account created! Please check your email to verify your address, then sign in.</p>
              <Link href="/login" className="btn-primary w-full">Go to Sign In</Link>
            </div>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-700">Full Name</label>
                <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field mt-1" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-700">Email</label>
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field mt-1" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-700">Password (min 8 chars)</label>
                <input required minLength={8} type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field mt-1" />
              </div>
              {error && (
                <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {error}
                </div>
              )}
              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                {loading ? 'Creating...' : 'Create Account'}
              </button>
              <p className="text-center text-xs text-gray-500">
                Already have an account? <Link href="/login" className="font-semibold text-brand-blue hover:underline">Sign In</Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </StoreShell>
  );
}
