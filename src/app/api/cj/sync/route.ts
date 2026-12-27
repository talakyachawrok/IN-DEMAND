import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { cjGetInventoryByVid, isCJReady } from '@/backend/cj/client';
import { writeAuditLog } from '@/backend/services/audit';

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  if (!isCJReady()) {
    return NextResponse.json({ error: 'CJ_API_KEY is not configured.' }, { status: 503 });
  }
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });

  const body = await request.json().catch(() => ({}));
  let query = admin.from('product_variants').select('id, product_id, cj_vid').not('cj_vid', 'is', null).limit(50);
  if (typeof body?.productId === 'string') query = query.eq('product_id', body.productId);

  const { data: variants } = await query;
  if (!variants || variants.length === 0) {
    return NextResponse.json({ ok: true, syncedCount: 0, message: 'No CJ-mapped variants found.' });
  }

  let syncedCount = 0;
  const errors: Array<{ vid: string; error: string }> = [];
  for (const v of variants) {
    if (!v.cj_vid) continue;
    try {
      const stocks = await cjGetInventoryByVid(v.cj_vid);
      const total = (stocks || []).reduce((sum, s) => sum + Number(s.totalInventoryNum ?? s.cjInventoryNum ?? 0), 0);
      await admin.from('product_variants').update({ stock_quantity: total }).eq('id', v.id);
      await admin.from('inventory').upsert(
        {
          product_id: v.product_id,
          variant_id: v.id,
          warehouse_code: 'CJ_GLOBAL',
          quantity_available: total,
          cj_inventory: total,
          last_synced_at: new Date().toISOString(),
        },
        { onConflict: 'variant_id,warehouse_code' }
      );
      syncedCount++;
    } catch (err) {
      errors.push({ vid: v.cj_vid, error: err instanceof Error ? err.message : 'Stock sync error' });
    }
  }

  await writeAuditLog({
    actorUserId: auth.session.userId,
    actorEmail: auth.session.email,
    action: 'cj_inventory_synced',
    entityType: 'inventory',
    details: { syncedCount, errorCount: errors.length },
  });

  return NextResponse.json({ ok: true, syncedCount, errors });
}
