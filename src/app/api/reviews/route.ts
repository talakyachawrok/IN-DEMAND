import { NextRequest, NextResponse } from 'next/server';
import { reviewSubmitSchema } from '@/backend/security/validation';
import { requireUser } from '@/backend/security/auth';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';

export async function POST(request: NextRequest) {
  const auth = await requireUser();
  if (auth.response) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = reviewSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid review data' },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  // Check if customer genuinely purchased this product
  const { data: verifiedOrder } = await admin
    .from('orders')
    .select('id, items:order_items(product_id)')
    .eq('user_id', auth.session.userId)
    .eq('payment_status', 'paid')
    .limit(50);

  let matchedOrderId: string | null = null;
  for (const ord of verifiedOrder || []) {
    const items = (ord.items || []) as Array<{ product_id: string | null }>;
    if (items.some((i) => i.product_id === parsed.data.product_id)) {
      matchedOrderId = ord.id;
      break;
    }
  }

  const { error } = await admin.from('reviews').insert({
    product_id: parsed.data.product_id,
    user_id: auth.session.userId,
    order_id: matchedOrderId,
    author_name: auth.session.fullName || auth.session.email.split('@')[0],
    rating: parsed.data.rating,
    title: parsed.data.title || null,
    comment: parsed.data.comment,
    verified_purchase: Boolean(matchedOrderId),
    source: 'customer',
    status: 'pending', // Always moderated before display
  });

  if (error) {
    return NextResponse.json({ error: 'Could not submit review' }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    message: 'Thank you! Your review has been submitted for verification before publishing.',
  });
}
