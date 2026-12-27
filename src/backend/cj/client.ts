import { createAdminSupabaseClient } from '@/backend/supabase/admin';

/**
 * Official CJdropshipping API 2.0 Client
 * Documentation: https://developers.cjdropshipping.com/
 *
 * All endpoints strictly match official API 2.0 specifications:
 * - POST /v1/authentication/getAccessToken
 * - POST /v1/authentication/refreshAccessToken
 * - GET  /v1/product/getCategory
 * - GET  /v1/product/listV2
 * - GET  /v1/product/query
 * - GET  /v1/product/variant/query
 * - GET  /v1/product/stock/queryByVid
 * - POST /v1/logistic/freightCalculate
 * - POST /v1/shopping/order/createOrderV2
 * - POST /v1/shopping/pay/payBalanceV2
 * - GET  /v1/shopping/order/getOrderDetail
 * - GET  /v1/logistic/trackInfo
 *
 * Never call this module from client components — CJ_API_KEY is server-only.
 */

export class CJApiError extends Error {
  code?: number;
  requestId?: string;
  constructor(message: string, code?: number, requestId?: string) {
    super(message);
    this.name = 'CJApiError';
    this.code = code;
    this.requestId = requestId;
  }
}

interface CJEnvelope<T> {
  code: number;
  result: boolean;
  message: string;
  data: T;
  requestId?: string;
}

interface CJTokenData {
  openId: number;
  accessToken: string;
  accessTokenExpiryDate: string;
  refreshToken: string;
  refreshTokenExpiryDate: string;
}

const CJ_BASE_URL =
  (process.env.CJ_API_BASE_URL || 'https://developers.cjdropshipping.com/api2.0').replace(/\/$/, '');

let memoryToken: {
  accessToken: string;
  expiresAt: number;
  refreshToken?: string;
  refreshExpiresAt?: number;
} | null = null;

export function isCJReady(): boolean {
  return Boolean(process.env.CJ_API_KEY);
}

async function loadCachedToken(): Promise<typeof memoryToken> {
  const now = Date.now();
  if (memoryToken && memoryToken.expiresAt > now + 5 * 60_000) {
    return memoryToken;
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return memoryToken;

  const { data } = await admin
    .from('cj_tokens')
    .select('access_token, access_token_expiry, refresh_token, refresh_token_expiry')
    .eq('id', 'default')
    .maybeSingle();

  if (!data) return null;

  const cached = {
    accessToken: data.access_token as string,
    expiresAt: new Date(data.access_token_expiry as string).getTime(),
    refreshToken: (data.refresh_token as string) || undefined,
    refreshExpiresAt: data.refresh_token_expiry
      ? new Date(data.refresh_token_expiry as string).getTime()
      : undefined,
  };
  memoryToken = cached;
  return cached;
}

async function persistToken(data: CJTokenData): Promise<void> {
  memoryToken = {
    accessToken: data.accessToken,
    expiresAt: new Date(data.accessTokenExpiryDate).getTime(),
    refreshToken: data.refreshToken,
    refreshExpiresAt: new Date(data.refreshTokenExpiryDate).getTime(),
  };

  const admin = createAdminSupabaseClient();
  if (!admin) return;

  await admin.from('cj_tokens').upsert({
    id: 'default',
    open_id: data.openId,
    access_token: data.accessToken,
    access_token_expiry: data.accessTokenExpiryDate,
    refresh_token: data.refreshToken,
    refresh_token_expiry: data.refreshTokenExpiryDate,
  });
}

async function requestNewAccessToken(): Promise<string> {
  const apiKey = process.env.CJ_API_KEY;
  if (!apiKey) {
    throw new CJApiError(
      'CJdropshipping API key (CJ_API_KEY) is not configured in server environment variables.',
      401
    );
  }

  const res = await fetch(`${CJ_BASE_URL}/v1/authentication/getAccessToken`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ apiKey }),
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });

  const json = (await res.json()) as CJEnvelope<CJTokenData>;
  if (!res.ok || !json.result || !json.data?.accessToken) {
    throw new CJApiError(
      json.message || 'Failed to obtain CJdropshipping access token',
      json.code || res.status,
      json.requestId
    );
  }

  await persistToken(json.data);
  return json.data.accessToken;
}

async function refreshAccessToken(refreshToken: string): Promise<string> {
  const res = await fetch(`${CJ_BASE_URL}/v1/authentication/refreshAccessToken`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });

  const json = (await res.json()) as CJEnvelope<CJTokenData>;
  if (!res.ok || !json.result || !json.data?.accessToken) {
    return requestNewAccessToken();
  }

  await persistToken(json.data);
  return json.data.accessToken;
}

export async function getCJAccessToken(): Promise<string> {
  const cached = await loadCachedToken();
  const now = Date.now();

  if (cached && cached.expiresAt > now + 5 * 60_000) {
    return cached.accessToken;
  }

  if (
    cached?.refreshToken &&
    cached.refreshExpiresAt &&
    cached.refreshExpiresAt > now + 5 * 60_000
  ) {
    return refreshAccessToken(cached.refreshToken);
  }

  return requestNewAccessToken();
}

async function cjFetch<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST';
    body?: Record<string, unknown>;
    extraHeaders?: Record<string, string>;
  } = {},
  retryOnAuth = true
): Promise<T> {
  const token = await getCJAccessToken();
  const method = options.method || 'GET';

  const res = await fetch(`${CJ_BASE_URL}${path}`, {
    method,
    headers: {
      'CJ-Access-Token': token,
      ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
      ...(options.extraHeaders || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  });

  const json = (await res.json()) as CJEnvelope<T>;

  // Refresh once if token expired/invalid
  if (retryOnAuth && (res.status === 401 || json.code === 1600001 || json.code === 1600002)) {
    memoryToken = null;
    await requestNewAccessToken();
    return cjFetch<T>(path, options, false);
  }

  if (!res.ok || json.result === false) {
    throw new CJApiError(
      json.message || `CJ API error on ${path}`,
      json.code || res.status,
      json.requestId
    );
  }

  return json.data;
}

// ============================================================================
// PUBLIC API METHODS (Official CJ API 2.0)
// ============================================================================

export async function cjTestConnection() {
  const token = await getCJAccessToken();
  const cached = await loadCachedToken();
  return {
    connected: Boolean(token),
    expiresAt: cached?.expiresAt ? new Date(cached.expiresAt).toISOString() : null,
  };
}

export async function cjGetCategories() {
  return cjFetch<unknown[]>('/v1/product/getCategory');
}

export interface CJListProductsParams {
  keyWord?: string;
  page?: number;
  size?: number;
  categoryId?: string;
  countryCode?: string;
  startSellPrice?: number;
  endSellPrice?: number;
  addMarkStatus?: 0 | 1;
}

export async function cjListProducts(params: CJListProductsParams) {
  const qs = new URLSearchParams();
  qs.set('page', String(Math.max(1, Math.min(1000, params.page || 1))));
  qs.set('size', String(Math.max(1, Math.min(100, params.size || 20))));
  if (params.keyWord) qs.set('keyWord', params.keyWord);
  if (params.categoryId) qs.set('categoryId', params.categoryId);
  if (params.countryCode) qs.set('countryCode', params.countryCode);
  if (typeof params.startSellPrice === 'number')
    qs.set('startSellPrice', String(params.startSellPrice));
  if (typeof params.endSellPrice === 'number')
    qs.set('endSellPrice', String(params.endSellPrice));
  if (params.addMarkStatus === 0 || params.addMarkStatus === 1)
    qs.set('addMarkStatus', String(params.addMarkStatus));

  return cjFetch<{
    pageSize?: number;
    pageNumber?: number;
    totalRecords?: number;
    totalPages?: number;
    content?: Array<Record<string, unknown>>;
    list?: Array<Record<string, unknown>>;
  }>(`/v1/product/listV2?${qs.toString()}`);
}

export async function cjGetProductDetail(pid: string, includeFeatures = true) {
  const qs = new URLSearchParams({ pid });
  if (includeFeatures) {
    qs.append('features', 'enable_description');
    qs.append('features', 'enable_inventory');
    qs.append('features', 'enable_category');
  }
  return cjFetch<Record<string, unknown>>(`/v1/product/query?${qs.toString()}`);
}

export async function cjGetProductVariants(pid: string) {
  const qs = new URLSearchParams({ pid });
  return cjFetch<Array<Record<string, unknown>>>(`/v1/product/variant/query?${qs.toString()}`);
}

export async function cjGetInventoryByVid(vid: string) {
  const qs = new URLSearchParams({ vid });
  return cjFetch<
    Array<{
      areaId?: number;
      areaEn?: string;
      countryCode?: string;
      totalInventoryNum?: number;
      cjInventoryNum?: number;
      factoryInventoryNum?: number;
      verifiedWarehouse?: number;
    }>
  >(`/v1/product/stock/queryByVid?${qs.toString()}`);
}

export interface CJFreightOption {
  logisticAging: string;
  logisticPrice: number;
  logisticPriceCn?: number;
  logisticName: string;
  taxesFee?: number;
  clearanceOperationFee?: number;
}

export async function cjCalculateFreight(params: {
  startCountryCode?: string;
  endCountryCode: string;
  zip?: string;
  products: Array<{ quantity: number; vid: string }>;
}) {
  return cjFetch<CJFreightOption[]>('/v1/logistic/freightCalculate', {
    method: 'POST',
    body: {
      startCountryCode: params.startCountryCode || 'CN',
      endCountryCode: params.endCountryCode.toUpperCase(),
      ...(params.zip ? { zip: params.zip } : {}),
      shippingMode: 2, // Merchant (Seller) Logistics
      products: params.products,
    },
  });
}

export interface CJCreateOrderInput {
  orderNumber: string;
  shippingZip: string;
  shippingCountryCode: string;
  shippingCountry: string;
  shippingProvince: string;
  shippingCity: string;
  shippingAddress: string;
  shippingAddress2?: string;
  shippingPhone: string;
  shippingCustomerName: string;
  email?: string;
  logisticName: string;
  payType?: '2' | '3';
  products: Array<{
    vid: string;
    quantity: number;
    storeLineItemId?: string;
  }>;
}

export async function cjCreateOrderV2(input: CJCreateOrderInput) {
  const headers: Record<string, string> = {};
  if (process.env.CJ_PLATFORM_TOKEN) {
    headers['platformToken'] = process.env.CJ_PLATFORM_TOKEN;
  }
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    headers['Referer'] = process.env.NEXT_PUBLIC_SITE_URL;
  }

  return cjFetch<{
    orderId: string;
    orderNumber: string;
    shipmentOrderId?: string;
    orderAmount?: number;
    actualPayment?: number;
    logisticName?: string;
  }>('/v1/shopping/order/createOrderV2', {
    method: 'POST',
    extraHeaders: headers,
    body: {
      ...input,
      // Default to payType "3" (create order only, requires explicit balance payment approval)
      payType: input.payType || (process.env.CJ_ORDER_PAY_TYPE === '2' ? '2' : '3'),
    },
  });
}

export async function cjPayBalanceV2(shipmentOrderId: string, payId?: string) {
  return cjFetch<Record<string, unknown>>('/v1/shopping/pay/payBalanceV2', {
    method: 'POST',
    body: {
      shipmentOrderId,
      ...(payId ? { payId } : {}),
    },
  });
}

export async function cjGetOrderDetail(orderId: string) {
  const qs = new URLSearchParams({ orderId });
  return cjFetch<{
    orderId?: string;
    orderNum?: string;
    orderStatus?: string;
    trackNumber?: string;
    logisticName?: string;
    orderAmount?: number;
    productAmount?: number;
    postageAmount?: number;
    createDate?: string;
    [key: string]: unknown;
  }>(`/v1/shopping/order/getOrderDetail?${qs.toString()}`);
}

export interface CJTrackInfoResult {
  trackingNumber?: string;
  logisticName?: string;
  trackingFrom?: string;
  trackingTo?: string;
  deliveryDay?: string;
  deliveryTime?: string;
  trackingStatus?: string;
  lastMileCarrier?: string;
  lastTrackNumber?: string;
  routes?: Array<{
    acceptAddress?: string;
    acceptTime?: string;
    remark?: string;
  }>;
}

export async function cjGetTrackInfo(trackNumbers: string[]) {
  const qs = new URLSearchParams();
  trackNumbers.forEach((tn) => qs.append('trackNumber', tn));
  return cjFetch<CJTrackInfoResult[]>(`/v1/logistic/trackInfo?${qs.toString()}`);
}
