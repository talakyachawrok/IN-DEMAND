import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { couponCreateSchema } from '@/backend/security/validation';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ coupons: [], configured: false });
  const { data } = await admin.from('coupons').select('*').order('created_at', { ascending: false });
  return NextResponse.json({ coupons: data || [], configured: true });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  const body = await request.json().catch(() => null);
  const parsed = couponCreateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  const { data, error } = await admin.from('coupons').insert(parsed.data).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, coupon: data });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  const id = request.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Coupon id required' }, { status: 400 });
  await admin.from('coupons').delete().eq('id', id);
  return NextResponse.json({ ok: true });
}
