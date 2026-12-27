import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { checkRateLimit, getClientIp } from '@/backend/security/rate-limit';

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(`coupon:${getClientIp(request)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const code = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : '';
  const subtotal = Number(body?.subtotal || 0);

  if (!code || subtotal <= 0) {
    return NextResponse.json({ error: 'Valid coupon code and order subtotal required.' }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: 'Coupons require Supabase configuration.' }, { status: 503 });
  }

  const { data: coupon } = await admin
    .from('coupons')
    .select('*')
    .eq('code', code)
    .eq('is_active', true)
    .maybeSingle();

  if (!coupon) {
    return NextResponse.json({ error: 'Coupon code is invalid or inactive.' }, { status: 404 });
  }

  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: 'This coupon has expired.' }, { status: 400 });
  }
  if (coupon.starts_at && new Date(coupon.starts_at).getTime() > Date.now()) {
    return NextResponse.json({ error: 'This coupon is not active yet.' }, { status: 400 });
  }
  if (coupon.usage_limit && coupon.usage_count >= coupon.usage_limit) {
    return NextResponse.json({ error: 'This coupon has reached its usage limit.' }, { status: 400 });
  }
  if (subtotal < Number(coupon.min_order_value || 0)) {
    return NextResponse.json(
      { error: `Minimum order value of $${Number(coupon.min_order_value).toFixed(2)} required.` },
      { status: 400 }
    );
  }

  let discount =
    coupon.discount_type === 'percentage'
      ? (subtotal * Number(coupon.discount_value)) / 100
      : Number(coupon.discount_value);

  if (coupon.max_discount_amount) {
    discount = Math.min(discount, Number(coupon.max_discount_amount));
  }
  discount = Math.round(Math.min(discount, subtotal) * 100) / 100;

  return NextResponse.json({
    valid: true,
    code: coupon.code,
    discountType: coupon.discount_type,
    discountValue: Number(coupon.discount_value),
    discountAmount: discount,
    description: coupon.description,
  });
}
