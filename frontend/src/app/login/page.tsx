'use client';

import React, { useEffect, useRef, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, AlertCircle, RefreshCw } from 'lucide-react';
import { StoreShell } from '@/components/layout/StoreShell';
import { createClient } from '@/lib/supabase/client';
import { getAuthCallbackUrl, sanitizeNextPath } from '@/lib/site-url';

const EMAIL_COOLDOWN_SECONDS = 60;

function formatAuthError(err: unknown): string {
  const message = err instanceof Error ? err.message : 'Unable to sign in';
  const lower = message.toLowerCase();
  if (lower.includes('rate limit') || lower.includes('too many') || lower.includes('over_email_send')) {
    return 'Too many email requests. Please wait a minute before trying again.';
  }
  return message;
}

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
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const submittingRef = useRef(false);
  const emailActionRef = useRef(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || loading) return;
    submittingRef.current = true;
    setLoading(true);
    setError('');
    setInfoMsg('');
    setNeedsConfirmation(false);

    try {
      const supabase = createClient();
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (authErr) {
        if (authErr.message.toLowerCase().includes('email not confirmed')) {
          setNeedsConfirmation(true);
        }
        throw authErr;
      }
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const handleResendConfirmation = async () => {
    if (emailActionRef.current || cooldown > 0) return;
    if (!email.trim()) {
      setError('Enter your email address above first.');
      return;
    }
    emailActionRef.current = true;
    setError('');
    setInfoMsg('');

    try {
      const supabase = createClient();
      const { error: resendErr } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim().toLowerCase(),
        options: { emailRedirectTo: getAuthCallbackUrl('/account') },
      });
      if (resendErr) throw resendErr;
      setInfoMsg('Confirmation email sent. Please check your inbox and spam folder.');
      setCooldown(EMAIL_COOLDOWN_SECONDS);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      emailActionRef.current = false;
    }
  };

  const handleReset = async () => {
    if (emailActionRef.current || cooldown > 0) return;
    if (!email.trim()) {
      setError('Enter your email address above first.');
      return;
    }
    emailActionRef.current = true;
    setError('');
    setInfoMsg('');

    try {
      const supabase = createClient();
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: getAuthCallbackUrl('/reset-password') }
      );
      if (resetErr) throw resetErr;
      setInfoMsg('Password reset link sent. Please check your email.');
      setCooldown(EMAIL_COOLDOWN_SECONDS);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      emailActionRef.current = false;
    }
  };

  return (
    <div className="container-app py-16 max-w-md">
      <div className="rounded-3xl border border-brand-border bg-white p-8 shadow-editorial">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-brand-surface text-brand-ink">
            <Lock className="h-5 w-5 stroke-[1.5]" />
          </div>
          <h1 className="font-display text-2xl font-semibold">Sign In</h1>
          <p className="mt-1 text-xs text-brand-muted">Access your IN DEMAND orders, wishlist & profile.</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="eyebrow">Email</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field mt-1.5" />
          </div>
          <div>
            <label className="eyebrow">Password</label>
            <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field mt-1.5" />
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </div>
          )}

          {infoMsg && (
            <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">{infoMsg}</p>
          )}

          {needsConfirmation && (
            <button
              type="button"
              onClick={handleResendConfirmation}
              disabled={cooldown > 0}
              className="btn-outline w-full py-2.5 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {cooldown > 0 ? `Resend confirmation in ${cooldown}s` : 'Resend confirmation email'}
            </button>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={handleReset}
            disabled={cooldown > 0}
            className="text-brand-muted hover:text-brand-ink disabled:opacity-50"
          >
            {cooldown > 0 ? `Wait ${cooldown}s` : 'Forgot password?'}
          </button>
          <Link href="/register" className="font-semibold text-brand-ink underline underline-offset-4">
            Create account
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <StoreShell>
      <Suspense fallback={<div className="py-20 text-center text-sm text-brand-muted">Loading...</div>}>
        <LoginInner />
      </Suspense>
    </StoreShell>
  );
}
