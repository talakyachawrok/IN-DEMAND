import { NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getSiteUrl, sanitizeNextPath } from '@/lib/site-url';

/**
 * Supabase Auth Callback Handler (Next.js App Router)
 * Supports BOTH:
 * 1. PKCE flow (?code=...) — standard signUp emailRedirectTo & resetPasswordForEmail
 * 2. Token-hash OTP flow (?token_hash=...&type=signup|recovery|email|magiclink)
 *
 * Uses x-forwarded-host behind Vercel proxy and sanitizes `next` against open redirects.
 */
export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const tokenHash = requestUrl.searchParams.get('token_hash');
  const type = requestUrl.searchParams.get('type') as EmailOtpType | null;
  const fallbackNext = type === 'recovery' ? '/reset-password' : '/account';
  const safeNext = sanitizeNextPath(requestUrl.searchParams.get('next'), fallbackNext);

  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
  const baseOrigin =
    forwardedHost && !forwardedHost.includes('localhost')
      ? `${forwardedProto}://${forwardedHost}`
      : getSiteUrl();

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(`${baseOrigin}/login?error=supabase_not_configured`);
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${baseOrigin}${safeNext}`);
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      return NextResponse.redirect(`${baseOrigin}${safeNext}`);
    }
  }

  return NextResponse.redirect(`${baseOrigin}/login?error=auth_callback_failed`);
}
