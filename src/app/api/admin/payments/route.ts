import { NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { getIntegrationStatus } from '@/backend/config/env';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const admin = createAdminSupabaseClient();
  const integrations = getIntegrationStatus();
  if (!admin) return NextResponse.json({ payments: [], configured: false, integrations });

  const { data } = await admin
    .from('payments')
    .select('*, order:orders(order_number, customer_name, customer_email, total_amount)')
    .order('created_at', { ascending: false })
    .limit(200);

  return NextResponse.json({ configured: true, payments: data || [], integrations });
}
