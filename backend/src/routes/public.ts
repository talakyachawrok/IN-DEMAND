import { Router, Request, Response } from 'express';
import { getIntegrationStatus } from '../config/env';
import { getLiveExchangeRates } from '../lib/currency';
import { DEFAULT_CATEGORIES } from '../lib/constants';
import { createAdminSupabaseClient } from '../supabase/admin';
import { cjGetTrackInfo, cjCalculateFreight, isCJReady } from '../cj/client';
import {
  contactTicketSchema,
  newsletterSchema,
  reviewSubmitSchema,
  trackOrderSchema,
} from '../security/validation';
import { checkRateLimit } from '../security/rate-limit';
import { generateTicketNumber } from '../lib/utils';
import { createAdminNotification } from '../services/audit';
import { sendTransactionalEmail } from '../email/client';
import { requireUserMiddleware } from '../security/auth';

export const publicRouter = Router();

function clientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string') return fwd.split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

// GET /api/health
publicRouter.get('/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    brand: 'IN DEMAND',
    service: 'backend',
    timestamp: new Date().toISOString(),
    integrations: getIntegrationStatus(),
  });
});

// GET /api/currency
publicRouter.get('/currency', async (_req: Request, res: Response) => {
  const snapshot = await getLiveExchangeRates();
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.json(snapshot);
});

// GET /api/categories
publicRouter.get('/categories', async (_req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    res.json({ categories: DEFAULT_CATEGORIES, dbConnected: false });
    return;
  }
  const { data } = await admin
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  res.json({
    categories: data && data.length > 0 ? data : DEFAULT_CATEGORIES,
    dbConnected: true,
  });
});

// GET /api/products
publicRouter.get('/products', async (req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    res.json({ products: [], total: 0, dbConnected: false });
    return;
  }

  let categoryId: string | null = null;
  if (typeof req.query.category === 'string' && req.query.category) {
    const { data: cat } = await admin
      .from('categories')
      .select('id')
      .eq('slug', req.query.category)
      .maybeSingle();
    if (!cat) {
      res.json({ products: [], total: 0, dbConnected: true });
      return;
    }
    categoryId = cat.id;
  }

  let query = admin
    .from('products')
    .select('*, category:categories(*), images:product_images(*), variants:product_variants(*)', {
      count: 'exact',
    })
    .eq('status', 'published');

  if (categoryId) query = query.eq('category_id', categoryId);
  if (req.query.trending === 'true') query = query.eq('is_trending', true);
  if (req.query.bestSeller === 'true') query = query.eq('is_best_seller', true);
  if (req.query.newArrival === 'true') query = query.eq('is_new_arrival', true);
  if (typeof req.query.q === 'string' && req.query.q.trim()) {
    const term = req.query.q.trim().replace(/[%_]/g, '');
    query = query.or(`title.ilike.%${term}%,short_description.ilike.%${term}%,description.ilike.%${term}%`);
  }

  switch (req.query.sort) {
    case 'price_asc':
      query = query.order('selling_price', { ascending: true });
      break;
    case 'price_desc':
      query = query.order('selling_price', { ascending: false });
      break;
    case 'popular':
      query = query.order('sales_count', { ascending: false });
      break;
    default:
      query = query.order('created_at', { ascending: false });
  }

  const limit = Math.min(Number(req.query.limit || 24), 60);
  const offset = Math.max(0, Number(req.query.offset || 0));
  query = query.range(offset, offset + limit - 1);

  const { data, count } = await query;
  res.json({ products: data || [], total: count || 0, dbConnected: true });
});

// GET /api/products/:slug
publicRouter.get('/products/:slug', async (req: Request, res: Response) => {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    res.status(404).json({ error: 'Database not configured' });
    return;
  }

  const { data: product } = await admin
    .from('products')
    .select('*, category:categories(*), images:product_images(*), variants:product_variants(*)')
    .eq('slug', req.params.slug)
    .eq('status', 'published')
    .maybeSingle();

  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const [reviewsRes, relatedRes] = await Promise.all([
    admin
      .from('reviews')
      .select('*')
      .eq('product_id', product.id)
      .eq('status', 'approved')
      .order('created_at', { ascending: false }),
    admin
      .from('products')
      .select('*, images:product_images(*), variants:product_variants(*)')
      .eq('status', 'published')
      .neq('id', product.id)
      .limit(4),
  ]);

  res.json({
    product,
    reviews: reviewsRes.data || [],
    related: relatedRes.data || [],
  });
});

// POST /api/track
publicRouter.post('/track', async (req: Request, res: Response) => {
  const rl = checkRateLimit(`track:${clientIp(req)}`, 15, 60_000);
  if (!rl.allowed) {
    res.status(429).json({ error: 'Too many tracking requests. Please try again in a minute.' });
    return;
  }

  const parsed = trackOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Order number and email required.' });
    return;
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    res.status(503).json({ error: 'Order tracking requires Supabase configuration.' });
    return;
  }

  const { orderNumber, email } = parsed.data;
  const { data: order } = await admin
    .from('orders')
    .select('id, order_number, customer_email, order_status, payment_status, fulfillment_status, shipping_country_code, shipping_method, created_at, updated_at, shipments(*, events:shipment_events(*))')
    .ilike('order_number', orderNumber)
    .ilike('customer_email', email)
    .maybeSingle();

  if (!order) {
    res.status(404).json({ error: 'No matching order found for that order number and email.' });
    return;
  }

  const shipments = (order.shipments || []) as Array<{ id: string; tracking_number: string | null }>;
  if (isCJReady()) {
    const tns = shipments.map((s) => s.tracking_number).filter((t): t is string => Boolean(t));
    if (tns.length > 0) {
      await cjGetTrackInfo(tns).catch(() => null);
    }
  }

  res.json({ order });
});

// POST /api/newsletter
publicRouter.post('/newsletter', async (req: Request, res: Response) => {
  const rl = checkRateLimit(`newsletter:${clientIp(req)}`, 10, 60_000);
  if (!rl.allowed) { res.status(429).json({ error: 'Too many requests.' }); return; }

  const parsed = newsletterSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Valid email required.' }); return; }

  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Newsletter requires Supabase configuration.' }); return; }

  const { error } = await admin
    .from('newsletter_subscribers')
    .upsert({ email: parsed.data.email.toLowerCase(), source: parsed.data.source, status: 'active' }, { onConflict: 'email' });
  if (error) { res.status(500).json({ error: 'Could not subscribe right now.' }); return; }
  res.json({ ok: true, message: "You're subscribed to IN DEMAND updates!" });
});

// POST /api/contact
publicRouter.post('/contact', async (req: Request, res: Response) => {
  const rl = checkRateLimit(`contact:${clientIp(req)}`, 5, 60_000);
  if (!rl.allowed) { res.status(429).json({ error: 'Too many inquiries.' }); return; }

  const parsed = contactTicketSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.issues[0]?.message }); return; }

  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Support tickets require Supabase configuration.' }); return; }

  const ticketNumber = generateTicketNumber();
  const { error } = await admin.from('support_tickets').insert({
    ticket_number: ticketNumber,
    name: parsed.data.name,
    email: parsed.data.email.toLowerCase(),
    order_number: parsed.data.order_number || null,
    subject: parsed.data.subject,
    message: parsed.data.message,
    status: 'open',
  });
  if (error) { res.status(500).json({ error: 'Failed to submit inquiry.' }); return; }

  await createAdminNotification({
    type: 'support_ticket',
    title: `New Support Ticket: ${ticketNumber}`,
    message: `${parsed.data.name}: ${parsed.data.subject}`,
  });

  await sendTransactionalEmail({
    to: parsed.data.email,
    template: 'support_ticket_received',
    subject: `We received your request (${ticketNumber}) | IN DEMAND`,
    title: 'Support request received',
    bodyHtml: `<p>Hi ${parsed.data.name},</p><p>Your ticket reference is <strong>${ticketNumber}</strong>.</p>`,
  });
  res.json({ ok: true, ticketNumber });
});

// POST /api/coupons/validate
publicRouter.post('/coupons/validate', async (req: Request, res: Response) => {
  const rl = checkRateLimit(`coupon:${clientIp(req)}`, 20, 60_000);
  if (!rl.allowed) { res.status(429).json({ error: 'Too many requests' }); return; }

  const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
  const subtotal = Number(req.body?.subtotal || 0);
  if (!code || subtotal <= 0) { res.status(400).json({ error: 'Valid coupon code and subtotal required.' }); return; }

  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Coupons require Supabase configuration.' }); return; }

  const { data: coupon } = await admin.from('coupons').select('*').eq('code', code).eq('is_active', true).maybeSingle();
  if (!coupon) { res.status(404).json({ error: 'Coupon is invalid or inactive.' }); return; }
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
    res.status(400).json({ error: 'Coupon has expired.' }); return;
  }
  if (subtotal < Number(coupon.min_order_value || 0)) {
    res.status(400).json({ error: `Minimum order value $${Number(coupon.min_order_value).toFixed(2)} required.` }); return;
  }

  let discount = coupon.discount_type === 'percentage'
    ? (subtotal * Number(coupon.discount_value)) / 100
    : Number(coupon.discount_value);
  if (coupon.max_discount_amount) discount = Math.min(discount, Number(coupon.max_discount_amount));
  discount = Math.round(Math.min(discount, subtotal) * 100) / 100;

  res.json({ valid: true, code: coupon.code, discountAmount: discount, description: coupon.description });
});

// POST /api/shipping/quote
publicRouter.post('/shipping/quote', async (req: Request, res: Response) => {
  const countryCode = typeof req.body?.countryCode === 'string' ? req.body.countryCode.toUpperCase() : 'US';
  const products = Array.isArray(req.body?.products) ? req.body.products : [];
  const validCj = products.filter((p: { vid?: string; quantity?: number }) => p.vid && Number(p.quantity) > 0);

  if (isCJReady() && validCj.length > 0) {
    try {
      const options = await cjCalculateFreight({ endCountryCode: countryCode, zip: req.body?.zip, products: validCj });
      res.json({ source: 'cjdropshipping_live', options: (options || []).sort((a, b) => a.logisticPrice - b.logisticPrice) });
      return;
    } catch { /* fallback below */ }
  }
  res.json({
    source: 'fallback_flat_rate',
    options: [{ logisticName: 'Standard International Shipping', logisticPrice: 6.95, logisticAging: '7-15 days (estimate)' }],
  });
});

// POST /api/reviews (Authenticated customer)
publicRouter.post('/reviews', requireUserMiddleware, async (req: Request, res: Response) => {
  const parsed = reviewSubmitSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.issues[0]?.message }); return; }

  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Database not configured' }); return; }

  const { error } = await admin.from('reviews').insert({
    product_id: parsed.data.product_id,
    user_id: req.user!.userId,
    author_name: req.user!.fullName || req.user!.email.split('@')[0],
    rating: parsed.data.rating,
    title: parsed.data.title || null,
    comment: parsed.data.comment,
    verified_purchase: false,
    source: 'customer',
    status: 'pending',
  });
  if (error) { res.status(500).json({ error: 'Could not submit review' }); return; }
  res.json({ ok: true, message: 'Thank you! Your review has been submitted for verification.' });
});
