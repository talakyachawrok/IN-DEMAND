import { NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { cjTestConnection, isCJReady } from '@/backend/cj/client';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  if (!isCJReady()) {
    return NextResponse.json({ connected: false, configured: false, error: 'CJ_API_KEY is not configured.' });
  }
  try {
    const result = await cjTestConnection();
    return NextResponse.json({ configured: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { configured: true, connected: false, error: err instanceof Error ? err.message : 'Connection failed' },
      { status: 502 }
    );
  }
}
