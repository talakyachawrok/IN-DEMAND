import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { cjCalculateFreight, isCJReady } from '@/backend/cj/client';

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  if (!isCJReady()) {
    return NextResponse.json({ error: 'CJ_API_KEY is not configured.' }, { status: 503 });
  }
  const body = await request.json().catch(() => null);
  const products = Array.isArray(body?.products) ? body.products : [];
  if (products.length === 0) {
    return NextResponse.json({ error: 'At least one variant (vid + quantity) required.' }, { status: 400 });
  }
  try {
    const options = await cjCalculateFreight({
      startCountryCode: body?.startCountryCode || 'CN',
      endCountryCode: typeof body?.endCountryCode === 'string' ? body.endCountryCode : 'US',
      zip: body?.zip,
      products,
    });
    return NextResponse.json({ options });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Freight calculation failed' }, { status: 502 });
  }
}
