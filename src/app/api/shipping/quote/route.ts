import { NextRequest, NextResponse } from 'next/server';
import { cjCalculateFreight, isCJReady } from '@/backend/cj/client';
import { checkRateLimit, getClientIp } from '@/backend/security/rate-limit';

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(`shipquote:${getClientIp(request)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const countryCode = typeof body?.countryCode === 'string' ? body.countryCode.toUpperCase() : 'US';
  const zip = typeof body?.zip === 'string' ? body.zip : undefined;
  const products = Array.isArray(body?.products) ? body.products : [];

  const validCjItems = products.filter(
    (p: { vid?: string; quantity?: number }) => typeof p.vid === 'string' && p.vid.length > 0 && Number(p.quantity) > 0
  );

  if (isCJReady() && validCjItems.length > 0) {
    try {
      const options = await cjCalculateFreight({
        endCountryCode: countryCode,
        zip,
        products: validCjItems.map((p: { vid: string; quantity: number }) => ({
          vid: p.vid,
          quantity: Math.max(1, Math.min(20, Number(p.quantity))),
        })),
      });
      return NextResponse.json({
        source: 'cjdropshipping_live',
        options: (options || []).sort((a, b) => a.logisticPrice - b.logisticPrice),
      });
    } catch (err) {
      return NextResponse.json({
        source: 'fallback_flat_rate',
        warning: err instanceof Error ? err.message : 'Live CJ quote unavailable',
        options: [
          {
            logisticName: 'Standard International Shipping',
            logisticPrice: 6.95,
            logisticAging: '7-15 days (estimate)',
          },
        ],
      });
    }
  }

  return NextResponse.json({
    source: 'fallback_flat_rate',
    note: isCJReady()
      ? 'Product is not linked to a CJ variant ID; using store flat-rate shipping.'
      : 'CJ API key not configured; using store flat-rate shipping.',
    options: [
      {
        logisticName: 'Standard International Shipping',
        logisticPrice: 6.95,
        logisticAging: '7-15 days (estimate)',
      },
    ],
  });
}
