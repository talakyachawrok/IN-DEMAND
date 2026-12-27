import { NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ customers: [], tickets: [], subscribers: [], configured: false });

  const [customers, tickets, subscribers] = await Promise.all([
    admin.from('customer_profiles').select('*').order('created_at', { ascending: false }).limit(200),
    admin.from('support_tickets').select('*').order('created_at', { ascending: false }).limit(100),
    admin.from('newsletter_subscribers').select('*').order('created_at', { ascending: false }).limit(200),
  ]);

  return NextResponse.json({
    configured: true,
    customers: customers.data || [],
    tickets: tickets.data || [],
    subscribers: subscribers.data || [],
  });
}
