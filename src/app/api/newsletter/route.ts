import { NextRequest, NextResponse } from 'next/server';
import { newsletterSchema } from '@/backend/security/validation';
import { checkRateLimit, getClientIp } from '@/backend/security/rate-limit';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(`newsletter:${getClientIp(request)}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: 'Newsletter storage requires Supabase to be configured.' },
      { status: 503 }
    );
  }

  const { error } = await admin.from('newsletter_subscribers').upsert(
    {
      email: parsed.data.email.toLowerCase(),
      source: parsed.data.source,
      status: 'active',
    },
    { onConflict: 'email' }
  );

  if (error) {
    return NextResponse.json({ error: 'Could not subscribe at this time.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, message: "You're subscribed to IN DEMAND updates!" });
}
