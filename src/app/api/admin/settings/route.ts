import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { writeAuditLog } from '@/backend/services/audit';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ settings: {}, configured: false });
  const { data } = await admin.from('store_settings').select('key, value, description, updated_at');
  const map: Record<string, unknown> = {};
  for (const row of data || []) map[row.key] = row.value;
  return NextResponse.json({ settings: map, configured: true });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  const body = await request.json().catch(() => null);
  if (!body?.key || typeof body.value !== 'object') {
    return NextResponse.json({ error: 'key and value object required' }, { status: 400 });
  }
  const { error } = await admin.from('store_settings').upsert({ key: String(body.key), value: body.value });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await writeAuditLog({
    actorUserId: auth.session.userId,
    actorEmail: auth.session.email,
    action: 'settings_updated',
    entityType: 'store_settings',
    entityId: String(body.key),
  });
  return NextResponse.json({ ok: true });
}
