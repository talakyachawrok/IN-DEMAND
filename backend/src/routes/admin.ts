import { Router, Request, Response } from 'express';
import { requireAdminMiddleware } from '../security/auth';
import { createAdminSupabaseClient } from '../supabase/admin';
import { categorySchema, couponCreateSchema, productCreateSchema, refundSchema } from '../security/validation';
import { slugify } from '../lib/utils';
import { submitOrderToCJ } from '../services/fulfillment';
import { cjGetOrderDetail, isCJReady } from '../cj/client';
import { refundRazorpayPayment } from '../payments/razorpay';
import { refundPayPalCapture } from '../payments/paypal';
import { writeAuditLog } from '../services/audit';
import { getIntegrationStatus } from '../config/env';

export const adminRouter = Router();
adminRouter.use(requireAdminMiddleware);

adminRouter.get('/overview', async (_req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  const integrations = getIntegrationStatus();
  if (!admin) {
    res.json({
      configured: false, integrations,
      kpis: { totalSales: 0, totalOrders: 0, totalCustomers: 0, totalProducts: 0, pendingOrders: 0, deliveredOrders: 0, totalRefunds: 0, estimatedProfit: 0, adExpenses: 0, paymentFees: 0 },
      chartData: [], recentOrders: [],
    });
    return;
  }

  const [ordersRes, customersRes, productsRes, refundsRes] = await Promise.all([
    admin.from('orders').select('*').order('created_at', { ascending: false }).limit(500),
    admin.from('customer_profiles').select('id', { count: 'exact', head: true }),
    admin.from('products').select('id', { count: 'exact', head: true }),
    admin.from('refunds').select('amount, status'),
  ]);
  const orders = ordersRes.data || [];
  const paid = orders.filter((o) => o.payment_status === 'paid' || o.payment_status === 'partially_refunded');
  const totalSales = paid.reduce((s, o) => s + Number(o.total_amount || 0), 0);
  const paymentFees = paid.reduce((s, o) => s + Number(o.payment_gateway_fee || 0), 0);
  const adExpenses = paid.reduce((s, o) => s + Number(o.ad_spend_allocation || 0), 0);
  const totalRefunds = (refundsRes.data || []).filter((r) => r.status === 'succeeded').reduce((s, r) => s + Number(r.amount || 0), 0);
  const estimatedProfit = paid.reduce((s, o) => s + Number(o.estimated_net_profit || 0), 0) - totalRefunds;

  res.json({
    configured: true, integrations,
    kpis: {
      totalSales: Math.round(totalSales * 100) / 100,
      totalOrders: orders.length,
      totalCustomers: customersRes.count || 0,
      totalProducts: productsRes.count || 0,
      pendingOrders: orders.filter((o) => ['new_order', 'payment_pending', 'payment_confirmed', 'ready_for_fulfillment', 'processing'].includes(o.order_status)).length,
      deliveredOrders: orders.filter((o) => o.order_status === 'delivered').length,
      totalRefunds: Math.round(totalRefunds * 100) / 100,
      estimatedProfit: Math.round(estimatedProfit * 100) / 100,
      adExpenses: Math.round(adExpenses * 100) / 100,
      paymentFees: Math.round(paymentFees * 100) / 100,
    },
    chartData: [],
    recentOrders: orders.slice(0, 8),
  });
});

adminRouter.get('/products', async (_req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) { res.json({ products: [], configured: false }); return; }
  const { data } = await admin.from('products').select('*, category:categories(id,name,slug), images:product_images(*), variants:product_variants(*)').order('created_at', { ascending: false }).limit(200);
  res.json({ configured: true, products: data || [] });
});

adminRouter.post('/products', async (req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Supabase not configured' }); return; }
  const parsed = productCreateSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.issues[0]?.message }); return; }
  const d = parsed.data;
  const slug = `${slugify(d.slug || d.title)}-${Date.now().toString(36).slice(-4)}`;
  const { data: product, error } = await admin.from('products').insert({
    title: d.title, slug, short_description: d.short_description || null, description: d.description || null,
    cost_price: d.cost_price, shipping_estimate_cost: d.shipping_estimate_cost, ad_allowance: d.ad_allowance,
    selling_price: d.selling_price, compare_at_price: d.compare_at_price || null, status: d.status,
    is_trending: d.is_trending, is_best_seller: d.is_best_seller, is_new_arrival: d.is_new_arrival,
    tags: d.tags, supplier_source: 'manual',
  }).select().single();
  if (error || !product) { res.status(500).json({ error: error?.message }); return; }
  if (d.images.length > 0) await admin.from('product_images').insert(d.images.map((img, i) => ({ product_id: product.id, url: img.url, sort_order: i, is_primary: i === 0 })));
  res.json({ ok: true, product });
});

adminRouter.patch('/products/:id', async (req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Supabase not configured' }); return; }
  const { data, error } = await admin.from('products').update(req.body).eq('id', req.params.id).select().single();
  if (error) { res.status(400).json({ error: error.message }); return; }
  res.json({ ok: true, product: data });
});

adminRouter.delete('/products/:id', async (req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Supabase not configured' }); return; }
  await admin.from('products').delete().eq('id', req.params.id);
  res.json({ ok: true });
});

adminRouter.get('/categories', async (_req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) { res.json({ categories: [] }); return; }
  const { data } = await admin.from('categories').select('*').order('sort_order', { ascending: true });
  res.json({ categories: data || [] });
});

adminRouter.post('/categories', async (req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Supabase not configured' }); return; }
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.issues[0]?.message }); return; }
  const { data, error } = await admin.from('categories').insert({ ...parsed.data, slug: slugify(parsed.data.slug || parsed.data.name) }).select().single();
  if (error) { res.status(400).json({ error: error.message }); return; }
  res.json({ ok: true, category: data });
});

adminRouter.delete('/categories', async (req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin || !req.query.id) { res.status(400).json({ error: 'Category id required' }); return; }
  await admin.from('categories').delete().eq('id', String(req.query.id));
  res.json({ ok: true });
});

adminRouter.get('/orders', async (req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) { res.json({ orders: [] }); return; }
  let q = admin.from('orders').select('*, items:order_items(*), shipments(*)').order('created_at', { ascending: false }).limit(200);
  if (typeof req.query.status === 'string' && req.query.status) q = q.eq('order_status', req.query.status);
  const { data } = await q;
  res.json({ orders: data || [] });
});

adminRouter.patch('/orders/:id', async (req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Supabase not configured' }); return; }
  const { data } = await admin.from('orders').update({ order_status: req.body.order_status }).eq('id', req.params.id).select().single();
  res.json({ ok: true, order: data });
});

adminRouter.post('/orders/:id/fulfill', async (req: Request, res: Response) => {
  if (req.body?.action === 'sync') {
    const admin = createAdminSupabaseClient();
    if (!admin || !isCJReady()) { res.status(503).json({ error: 'CJ or Supabase not configured' }); return; }
    const { data: ord } = await admin.from('orders').select('cj_order_id').eq('id', req.params.id).single();
    if (!ord?.cj_order_id) { res.status(400).json({ error: 'Not submitted to CJ yet' }); return; }
    const detail = await cjGetOrderDetail(ord.cj_order_id);
    res.json({ ok: true, detail });
    return;
  }
  const result = await submitOrderToCJ({
    orderId: String(req.params.id),
    actorUserId: req.admin!.userId,
    actorEmail: req.admin!.email,
  });
  if (!result.success) { res.status(400).json({ error: result.error || result.skippedReason }); return; }
  res.json({ ok: true, ...result });
});

adminRouter.get('/customers', async (_req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) { res.json({ customers: [], tickets: [], subscribers: [] }); return; }
  const [customers, tickets, subscribers] = await Promise.all([
    admin.from('customer_profiles').select('*').order('created_at', { ascending: false }).limit(200),
    admin.from('support_tickets').select('*').order('created_at', { ascending: false }).limit(100),
    admin.from('newsletter_subscribers').select('*').order('created_at', { ascending: false }).limit(200),
  ]);
  res.json({ customers: customers.data || [], tickets: tickets.data || [], subscribers: subscribers.data || [] });
});

adminRouter.get('/payments', async (_req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) { res.json({ payments: [] }); return; }
  const { data } = await admin.from('payments').select('*, order:orders(order_number, customer_email)').order('created_at', { ascending: false }).limit(200);
  res.json({ payments: data || [] });
});

adminRouter.get('/refunds', async (_req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) { res.json({ refunds: [] }); return; }
  const { data } = await admin.from('refunds').select('*, order:orders(order_number)').order('created_at', { ascending: false });
  res.json({ refunds: data || [] });
});

adminRouter.post('/refunds', async (req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Supabase not configured' }); return; }
  const parsed = refundSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.issues[0]?.message }); return; }
  const { data: payment } = await admin.from('payments').select('*').eq('order_id', parsed.data.order_id).eq('status', 'paid').maybeSingle();
  if (!payment?.provider_payment_id) { res.status(400).json({ error: 'No captured payment found.' }); return; }
  try {
    let providerRefundId: string | null = null;
    if (payment.provider === 'razorpay') {
      providerRefundId = (await refundRazorpayPayment({ paymentId: payment.provider_payment_id, amount: parsed.data.amount })).id;
    } else if (payment.provider === 'paypal') {
      providerRefundId = (await refundPayPalCapture({ captureId: payment.provider_payment_id, amount: parsed.data.amount, currency: payment.currency })).id;
    }
    const { data: refundRow } = await admin.from('refunds').insert({
      order_id: parsed.data.order_id, payment_id: payment.id, provider: payment.provider, provider_refund_id: providerRefundId,
      amount: parsed.data.amount, currency: payment.currency, reason: parsed.data.reason, status: 'succeeded', processed_by: req.admin!.userId,
    }).select().single();
    await writeAuditLog({ actorUserId: req.admin!.userId, actorEmail: req.admin!.email, action: 'refund_processed', entityType: 'refund', entityId: refundRow?.id });
    res.json({ ok: true, refund: refundRow });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'Refund failed' });
  }
});

adminRouter.get('/coupons', async (_req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) { res.json({ coupons: [] }); return; }
  const { data } = await admin.from('coupons').select('*').order('created_at', { ascending: false });
  res.json({ coupons: data || [] });
});

adminRouter.post('/coupons', async (req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Supabase not configured' }); return; }
  const parsed = couponCreateSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.issues[0]?.message }); return; }
  const { data, error } = await admin.from('coupons').insert(parsed.data).select().single();
  if (error) { res.status(400).json({ error: error.message }); return; }
  res.json({ ok: true, coupon: data });
});

adminRouter.delete('/coupons', async (req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin || !req.query.id) { res.status(400).json({ error: 'id required' }); return; }
  await admin.from('coupons').delete().eq('id', String(req.query.id));
  res.json({ ok: true });
});

adminRouter.get('/settings', async (_req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) { res.json({ settings: {} }); return; }
  const { data } = await admin.from('store_settings').select('key, value');
  const map: Record<string, unknown> = {};
  for (const r of data || []) map[r.key] = r.value;
  res.json({ settings: map });
});

adminRouter.put('/settings', async (req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Supabase not configured' }); return; }
  await admin.from('store_settings').upsert({ key: String(req.body.key), value: req.body.value });
  res.json({ ok: true });
});
