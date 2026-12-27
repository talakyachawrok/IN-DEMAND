import { NextResponse } from 'next/server';
import { getLiveExchangeRates } from '@/lib/currency';

export const dynamic = 'force-dynamic';

export async function GET() {
  const snapshot = await getLiveExchangeRates();
  return NextResponse.json(snapshot, {
    headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=600' },
  });
}
