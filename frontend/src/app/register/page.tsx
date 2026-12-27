'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { UserPlus, AlertCircle, CheckCircle2, Mail, RefreshCw } from 'lucide-react';
import { StoreShell } from '@/components/layout/StoreShell';
import { createClient } from '@/lib/supabase/client';
import { getAuthCallbackUrl } from '@/lib/site-url';

const RESEND_COOLDOWN_SECONDS = 60;

function formatAuthError(err: unknown): string {
  const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
  const lower = message.toLowerCase();
  if (lower.includes('rate limit') || lower.includes('too many') || lower.includes('over_email_send')) {
    return 'Too many email requests. Please wait a minute before trying again.';
  }
  if (lower.includes('already registered') || lower.includes('already exists')) {
    return 'An account with this email already exists. Try signing in or resending your confirmation email.';
  }
  return message;
}

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  // Resend confirmation state with strict cooldown
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resendError, setResendError] = useState('');
  const [cooldown, setCooldown] = useState(0);

  // Ref guard prevents accidental double-clicks firing two signup emails
  const submittingRef = useRef(false);
  const resendingRef = useRef(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || loading) return;
    submittingRef.current = true;
    setLoading(true);
    setError('');

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const supabase = createClient();
      const { error: signErr } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: getAuthCallbackUrl('/account'),
        },
      });
      if (signErr) throw signErr;

      setEmail(normalizedEmail);
      setDone(true);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const handleResend = async () => {
    if (resendingRef.current || resendLoading || cooldown > 0 || !email.trim()) return;
    resendingRef.current = true;
    setResendLoading(true);
    setResendError('');
    setResendMessage('');

    try {
      const supabase = createClient();
      const { error: resendErr } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo: getAuthCallbackUrl('/account'),
        },
      });
      if (resendErr) throw resendErr;

      setResendMessage('A new confirmation email has been sent. Check your inbox and spam folder.');
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setResendError(formatAuthError(err));
    } finally {
      setResendLoading(false);
      resendingRef.current = false;
    }
  };

  return (
    <StoreShell>
      <div className="container-app py-16 max-w-md">
        <div className="rounded-3xl border border-brand-border bg-white p-8 shadow-editorial">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-brand-surface text-brand-ink">
              {done ? <Mail className="h-5 w-5 stroke-[1.5]" /> : <UserPlus className="h-5 w-5 stroke-[1.5]" />}
            </div>
            <h1 className="font-display text-2xl font-semibold">
              {done ? 'Confirm Your Email' : 'Create Account'}
            </h1>
            <p className="mt-1 text-xs text-brand-muted">
              {done
                ? `We sent a verification link to ${email}.`
                : 'Track orders, save addresses & manage your wishlist.'}
            </p>
          </div>

          {done ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-brand-surface border border-brand-border p-4 text-xs leading-relaxed text-brand-muted flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
                <span>
                  Open the email from <strong>IN DEMAND</strong> and click the confirmation link to verify your account before signing in.
                </span>
              </div>

              {resendMessage && (
                <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">{resendMessage}</p>
              )}
              {resendError && (
                <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {resendError}
                </div>
              )}

              <button
                type="button"
                onClick={handleResend}
                disabled={resendLoading || cooldown > 0}
                className="btn-outline w-full py-3"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${resendLoading ? 'animate-spin' : ''}`} />
                {resendLoading
                  ? 'Sending...'
                  : cooldown > 0
                  ? `Resend email in ${cooldown}s`
                  : 'Resend confirmation email'}
              </button>

              <Link href="/login" className="btn-primary w-full py-3">
                Go to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="eyebrow">Full Name</label>
                <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field mt-1.5" />
              </div>
              <div>
                <label className="eyebrow">Email</label>
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field mt-1.5" />
              </div>
              <div>
                <label className="eyebrow">Password (min 8 chars)</label>
                <input required minLength={8} type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field mt-1.5" />
              </div>
              {error && (
                <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {error}
                </div>
              )}
              <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
              <p className="text-center text-xs text-brand-muted">
                Already have an account?{' '}
                <Link href="/login" className="font-semibold text-brand-ink underline underline-offset-4">
                  Sign In
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </StoreShell>
  );
}
