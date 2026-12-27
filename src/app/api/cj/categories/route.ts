import { NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { cjGetCategories, isCJReady } from '@/backend/cj/client';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  if (!isCJReady()) {
    return NextResponse.json({ error: 'CJ_API_KEY is not configured.', configured: false, categories: [] }, { status: 503 });
  }
  try {
    const categories = await cjGetCategories();
    return NextResponse.json({ configured: true, categories });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to fetch CJ categories' }, { status: 502 });
  }
}
