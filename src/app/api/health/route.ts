import { NextResponse } from 'next/server';
import { getIntegrationStatus } from '@/backend/config/env';

export const dynamic = 'force-dynamic';

export async function GET() {
  const status = getIntegrationStatus();
  return NextResponse.json({
    ok: true,
    brand: 'IN DEMAND',
    timestamp: new Date().toISOString(),
    integrations: status,
  });
}
