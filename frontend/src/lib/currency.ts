import { CurrencyCode } from '@/types';

export const DEFAULT_EXCHANGE_RATES: Record<CurrencyCode, number> = {
  USD: 1,
  AED: 3.6725,
  SAR: 3.75,
  GBP: 0.79,
  INR: 84.5,
  CAD: 1.4,
};

export interface ExchangeRateSnapshot {
  base: 'USD';
  rates: Record<CurrencyCode, number>;
  provider: string;
  updatedAt: string;
  isLive: boolean;
}

let cachedRates: { snapshot: ExchangeRateSnapshot; expiresAt: number } | null = null;

const ALLOWED_CODES: CurrencyCode[] = ['USD', 'AED', 'SAR', 'GBP', 'INR', 'CAD'];

export function isSupportedCurrency(code: string): code is CurrencyCode {
  return ALLOWED_CODES.includes(code as CurrencyCode);
}

export function convertFromUSD(
  amountUsd: number,
  targetCurrency: CurrencyCode,
  rates: Record<CurrencyCode, number> = DEFAULT_EXCHANGE_RATES
): number {
  const rate = rates[targetCurrency] ?? 1;
  return Math.round(amountUsd * rate * 100) / 100;
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode | string = 'USD',
  locale = 'en-US'
): string {
  const safeCurrency = isSupportedCurrency(currency) ? currency : 'USD';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: safeCurrency,
      minimumFractionDigits: safeCurrency === 'INR' ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${safeCurrency} ${amount.toFixed(2)}`;
  }
}

export function formatPriceFromUSD(
  amountUsd: number,
  targetCurrency: CurrencyCode,
  rates: Record<CurrencyCode, number> = DEFAULT_EXCHANGE_RATES
): string {
  const converted = convertFromUSD(amountUsd, targetCurrency, rates);
  return formatMoney(converted, targetCurrency);
}

export async function getLiveExchangeRates(): Promise<ExchangeRateSnapshot> {
  const now = Date.now();
  if (cachedRates && cachedRates.expiresAt > now) {
    return cachedRates.snapshot;
  }

  const endpoint = process.env.EXCHANGE_RATE_API_URL || 'https://open.er-api.com/v6/latest/USD';
  try {
    const headers: Record<string, string> = {};
    if (process.env.EXCHANGE_RATE_API_KEY) {
      headers['Authorization'] = `Bearer ${process.env.EXCHANGE_RATE_API_KEY}`;
    }
    const res = await fetch(endpoint, {
      headers,
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) throw new Error(`Exchange rate provider HTTP ${res.status}`);
    const data = await res.json();
    const rawRates = data.rates || data.conversion_rates || {};

    const rates: Record<CurrencyCode, number> = { ...DEFAULT_EXCHANGE_RATES };
    for (const code of ALLOWED_CODES) {
      if (typeof rawRates[code] === 'number' && rawRates[code] > 0) {
        rates[code] = Number(rawRates[code].toFixed(6));
      }
    }
    rates.USD = 1;

    const snapshot: ExchangeRateSnapshot = {
      base: 'USD',
      rates,
      provider: new URL(endpoint).hostname,
      updatedAt: new Date().toISOString(),
      isLive: true,
    };
    cachedRates = { snapshot, expiresAt: now + 3600 * 1000 };
    return snapshot;
  } catch {
    return {
      base: 'USD',
      rates: DEFAULT_EXCHANGE_RATES,
      provider: 'fallback_reference',
      updatedAt: new Date().toISOString(),
      isLive: false,
    };
  }
}
