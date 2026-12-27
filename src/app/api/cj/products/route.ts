import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { cjListProducts, isCJReady } from '@/backend/cj/client';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  if (!isCJReady()) {
    return NextResponse.json({ configured: false, error: 'CJ_API_KEY is required to browse supplier products.' }, { status: 503 });
  }
  const sp = request.nextUrl.searchParams;
  try {
    const data = await cjListProducts({
      keyWord: sp.get('keyWord') || undefined,
      page: Number(sp.get('page') || 1),
      size: Number(sp.get('size') || 20),
      categoryId: sp.get('categoryId') || undefined,
      countryCode: sp.get('countryCode') || undefined,
      startSellPrice: sp.get('startSellPrice') ? Number(sp.get('startSellPrice')) : undefined,
      endSellPrice: sp.get('endSellPrice') ? Number(sp.get('endSellPrice')) : undefined,
    });
    return NextResponse.json({ configured: true, data });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'CJ product search failed' }, { status: 502 });
  }
}
