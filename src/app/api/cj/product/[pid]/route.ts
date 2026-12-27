import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { cjGetInventoryByVid, cjGetProductDetail, cjGetProductVariants, isCJReady } from '@/backend/cj/client';

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest, context: { params: { pid: string } }) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  if (!isCJReady()) {
    return NextResponse.json({ error: 'CJ_API_KEY is not configured.' }, { status: 503 });
  }
  try {
    const [detail, variants] = await Promise.all([
      cjGetProductDetail(context.params.pid, true),
      cjGetProductVariants(context.params.pid).catch(() => []),
    ]);
    let firstVariantStock = null;
    const firstVid = (variants?.[0] as { vid?: string } | undefined)?.vid;
    if (firstVid) {
      firstVariantStock = await cjGetInventoryByVid(firstVid).catch(() => null);
    }
    return NextResponse.json({ detail, variants, firstVariantStock });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to fetch CJ product' }, { status: 502 });
  }
}
