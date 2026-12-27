import { Router, Request, Response } from 'express';
import { requireAdminMiddleware } from '../security/auth';
import {
  cjCalculateFreight,
  cjGetCategories,
  cjGetInventoryByVid,
  cjGetProductDetail,
  cjGetProductVariants,
  cjListProducts,
  cjTestConnection,
  isCJReady,
} from '../cj/client';
import { cjImportSchema } from '../security/validation';
import { createAdminSupabaseClient } from '../supabase/admin';
import { slugify } from '../lib/utils';
import { writeAuditLog } from '../services/audit';

export const cjRouter = Router();
cjRouter.use(requireAdminMiddleware);

cjRouter.get('/test', async (_req: Request, res: Response) => {
  if (!isCJReady()) { res.json({ connected: false, configured: false, error: 'CJ_API_KEY is not configured.' }); return; }
  try { res.json({ configured: true, ...(await cjTestConnection()) }); }
  catch (err) { res.status(502).json({ configured: true, connected: false, error: err instanceof Error ? err.message : 'Failed' }); }
});

cjRouter.get('/categories', async (_req: Request, res: Response) => {
  if (!isCJReady()) { res.status(503).json({ error: 'CJ_API_KEY is not configured.', categories: [] }); return; }
  try { res.json({ configured: true, categories: await cjGetCategories() }); }
  catch (err) { res.status(502).json({ error: err instanceof Error ? err.message : 'Failed' }); }
});

cjRouter.get('/products', async (req: Request, res: Response) => {
  if (!isCJReady()) { res.status(503).json({ error: 'CJ_API_KEY is required to browse supplier products.' }); return; }
  try {
    const data = await cjListProducts({
      keyWord: typeof req.query.keyWord === 'string' ? req.query.keyWord : undefined,
      page: Number(req.query.page || 1),
      size: Number(req.query.size || 20),
      categoryId: typeof req.query.categoryId === 'string' ? req.query.categoryId : undefined,
      countryCode: typeof req.query.countryCode === 'string' ? req.query.countryCode : undefined,
    });
    res.json({ configured: true, data });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'CJ search failed' });
  }
});

cjRouter.get('/product/:pid', async (req: Request, res: Response) => {
  if (!isCJReady()) { res.status(503).json({ error: 'CJ_API_KEY is not configured.' }); return; }
  try {
    const pid = String(req.params.pid);
    const [detail, variants] = await Promise.all([
      cjGetProductDetail(pid, true),
      cjGetProductVariants(pid).catch(() => []),
    ]);
    const firstVid = (variants?.[0] as { vid?: string } | undefined)?.vid;
    const firstVariantStock = firstVid ? await cjGetInventoryByVid(firstVid).catch(() => null) : null;
    res.json({ detail, variants, firstVariantStock });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'Failed to load CJ product' });
  }
});

cjRouter.post('/freight', async (req: Request, res: Response) => {
  if (!isCJReady()) { res.status(503).json({ error: 'CJ_API_KEY is not configured.' }); return; }
  const products = Array.isArray(req.body?.products) ? req.body.products : [];
  if (products.length === 0) { res.status(400).json({ error: 'Variant vid + quantity required.' }); return; }
  try {
    const options = await cjCalculateFreight({
      startCountryCode: req.body?.startCountryCode || 'CN',
      endCountryCode: req.body?.endCountryCode || 'US',
      zip: req.body?.zip,
      products,
    });
    res.json({ options });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'Freight calc failed' });
  }
});

cjRouter.post('/import', async (req: Request, res: Response) => {
  const parsed = cjImportSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.issues[0]?.message }); return; }
  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Supabase not configured.' }); return; }

  const d = parsed.data;
  const { data: existingMap } = await admin.from('cj_product_mappings').select('product_id').eq('cj_pid', d.cj_pid).maybeSingle();
  if (existingMap) { res.status(409).json({ error: `CJ product (${d.cj_pid}) is already imported.` }); return; }

  const slug = `${slugify(d.slug || d.title)}-${Date.now().toString(36).slice(-4)}`;
  const { data: product, error } = await admin
    .from('products')
    .insert({
      title: d.title, slug, short_description: d.short_description || null, description: d.description || null,
      cost_price: d.cost_price, shipping_estimate_cost: d.shipping_estimate_cost, ad_allowance: d.ad_allowance,
      payment_fee_estimate: d.payment_fee_estimate, selling_price: d.selling_price, compare_at_price: d.compare_at_price || null,
      status: d.status || 'draft', is_new_arrival: true, tags: d.tags, supplier_source: 'cjdropshipping',
      seo_title: d.seo_title || d.title, seo_description: d.seo_description || d.short_description || null,
    })
    .select()
    .single();
  if (error || !product) { res.status(500).json({ error: error?.message || 'Import failed' }); return; }

  await admin.from('cj_product_mappings').insert({
    product_id: product.id, cj_pid: d.cj_pid, cj_product_name: d.cj_product_name || d.title,
    cj_sell_price: d.cj_sell_price ?? d.cost_price, last_synced_at: new Date().toISOString(), sync_status: 'synced',
  });
  if (d.images.length > 0) {
    await admin.from('product_images').insert(d.images.map((img, i) => ({ product_id: product.id, url: img.url, alt_text: d.title, sort_order: i, is_primary: img.is_primary ?? i === 0 })));
  }
  if (d.variants.length > 0) {
    await admin.from('product_variants').insert(d.variants.map((v) => ({ ...v, product_id: product.id, is_active: true })));
  }
  await writeAuditLog({ actorUserId: req.admin!.userId, actorEmail: req.admin!.email, action: 'cj_product_imported', entityType: 'product', entityId: product.id, details: { cj_pid: d.cj_pid } });
  res.json({ ok: true, product });
});

cjRouter.post('/sync', async (req: Request, res: Response) => {
  if (!isCJReady()) { res.status(503).json({ error: 'CJ_API_KEY is not configured.' }); return; }
  const admin = createAdminSupabaseClient();
  if (!admin) { res.status(503).json({ error: 'Database unavailable' }); return; }

  const { data: variants } = await admin.from('product_variants').select('id, product_id, cj_vid').not('cj_vid', 'is', null).limit(50);
  let syncedCount = 0;
  for (const v of variants || []) {
    if (!v.cj_vid) continue;
    try {
      const stocks = await cjGetInventoryByVid(v.cj_vid);
      const total = (stocks || []).reduce((s, r) => s + Number(r.totalInventoryNum ?? r.cjInventoryNum ?? 0), 0);
      await admin.from('product_variants').update({ stock_quantity: total }).eq('id', v.id);
      syncedCount++;
    } catch { /* skip single error */ }
  }
  res.json({ ok: true, syncedCount });
});
