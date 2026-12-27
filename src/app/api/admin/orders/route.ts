import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ orders: [], configured: false });

  const sp = request.nextUrl.searchParams;
  let query = admin
    .from('orders')
    .select('*, items:order_items(*), shipments(*, events:shipment_events(*))')
    .order('created_at', { ascending: false })
    .limit(200);

  if (sp.get('status')) query = query.eq('order_status', sp.get('status')!);
  if (sp.get('paymentStatus')) query = query.eq('payment_status', sp.get('paymentStatus')!);
  if (sp.get('q')) {
    const q = sp.get('q')!.replace(/[%_]/g, '');
    query = query.or(`order_number.ilike.%${q}%,customer_email.ilike.%${q}%,customer_name.ilike.%${q}%`);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ configured: true, orders: data || [] });
}
