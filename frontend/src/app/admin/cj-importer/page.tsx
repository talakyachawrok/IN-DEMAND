'use client';

import { apiFetch } from '@/lib/api';

import React, { useState, useMemo } from 'react';
import { Search, Calculator, Truck, CheckCircle2, AlertCircle, Globe, Download } from 'lucide-react';
import { calculatePricing } from '@/lib/pricing';
import { formatMoney } from '@/lib/currency';
import { TARGET_COUNTRIES } from '@/lib/constants';

interface CJSearchItem {
  id?: string;
  pid?: string;
  nameEn?: string;
  productNameEn?: string;
  bigImage?: string;
  productImage?: string;
  sellPrice?: string | number;
  categoryId?: string;
  warehouseInventoryNum?: number;
}

export default function CJProductImporterPage() {
  const [keyword, setKeyword] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [results, setResults] = useState<CJSearchItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [connStatus, setConnStatus] = useState<string | null>(null);

  // Selected product & import editor
  const [selected, setSelected] = useState<Record<string, unknown> | null>(null);
  const [variants, setVariants] = useState<Array<Record<string, unknown>>>([]);
  const [freightCountry, setFreightCountry] = useState('US');
  const [freightOptions, setFreightOptions] = useState<Array<{ logisticName: string; logisticPrice: number; logisticAging: string }>>([]);

  // Pricing Calculator Inputs
  const [calcCost, setCalcCost] = useState(10);
  const [calcShip, setCalcShip] = useState(5);
  const [calcFeePct, setCalcFeePct] = useState(3.5);
  const [calcFeeFixed, setCalcFeeFixed] = useState(0.3);
  const [calcAd, setCalcAd] = useState(6);
  const [profitMode, setProfitMode] = useState<'fixed' | 'margin_percent'>('margin_percent');
  const [desiredProfit, setDesiredProfit] = useState(30);

  // Editable product fields before import
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editSeoTitle, setEditSeoTitle] = useState('');
  const [editSeoDesc, setEditSeoDesc] = useState('');
  const [editTags, setEditTags] = useState('');
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const pricing = useMemo(
    () =>
      calculatePricing({
        productCost: calcCost,
        shippingCost: calcShip,
        paymentFeePercent: calcFeePct,
        paymentFeeFixed: calcFeeFixed,
        adAllowance: calcAd,
        profitMode,
        desiredProfitValue: desiredProfit,
      }),
    [calcCost, calcShip, calcFeePct, calcFeeFixed, calcAd, profitMode, desiredProfit]
  );

  const handleTest = async () => {
    setConnStatus('Testing CJ API 2.0 authentication...');
    try {
      const res = await apiFetch('/api/cj/test');
      const data = await res.json();
      setConnStatus(
        data.connected
          ? `Connected to CJ API 2.0 (Token expires: ${data.expiresAt ? new Date(data.expiresAt).toLocaleDateString() : 'Active'})`
          : `Not connected: ${data.error || 'Missing CJ_API_KEY or NEXT_PUBLIC_API_URL'}`
      );
    } catch {
      setConnStatus('Cannot reach backend API. Deploy backend/ and set NEXT_PUBLIC_API_URL on Vercel.');
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearching(true);
    setError('');
    setResults([]);
    try {
      const qs = new URLSearchParams({ keyWord: keyword, size: '20' });
      if (countryCode) qs.set('countryCode', countryCode);
      const res = await apiFetch(`/api/cj/products?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'CJ search failed');
      const items = data.data?.content?.[0]?.productList || data.data?.list || data.data?.content || [];
      setResults(Array.isArray(items) ? items : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search error');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectProduct = async (item: CJSearchItem) => {
    const pid = item.pid || item.id;
    if (!pid) return;
    setImportMsg(null);
    setFreightOptions([]);
    const res = await apiFetch(`/api/cj/product/${encodeURIComponent(pid)}`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not load CJ product details');
      return;
    }
    const detail = data.detail || {};
    const vList = Array.isArray(data.variants) ? data.variants : [];
    setSelected({ ...detail, pid });
    setVariants(vList);

    const baseCost = Number(String(detail.sellPrice || item.sellPrice || '0').split('-')[0].trim()) || 0;
    setCalcCost(baseCost);
    const title = String(detail.productNameEn || item.productNameEn || item.nameEn || '');
    setEditTitle(title);
    setEditDesc(String(detail.description || '').replace(/<[^>]+>/g, ' ').slice(0, 4000));
    setEditSeoTitle(title.slice(0, 70));
    setEditSeoDesc(title.slice(0, 155));
  };

  const handleCalcFreight = async () => {
    const firstVid = variants[0]?.vid as string | undefined;
    if (!firstVid) return;
    const res = await apiFetch('/api/cj/freight', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endCountryCode: freightCountry, products: [{ vid: firstVid, quantity: 1 }] }),
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.options)) {
      setFreightOptions(data.options);
      if (data.options[0]?.logisticPrice) setCalcShip(Number(data.options[0].logisticPrice));
    }
  };

  const handleImport = async (status: 'draft' | 'published') => {
    if (!selected?.pid) return;
    setImporting(true);
    setImportMsg(null);

    const rawImages: string[] = [];
    if (typeof selected.productImage === 'string') {
      try {
        const parsed = JSON.parse(selected.productImage);
        if (Array.isArray(parsed)) rawImages.push(...parsed);
      } catch {
        rawImages.push(selected.productImage);
      }
    }
    if (typeof selected.productImageSet === 'object' && Array.isArray(selected.productImageSet)) {
      rawImages.push(...(selected.productImageSet as string[]));
    }

    const payload = {
      cj_pid: String(selected.pid),
      cj_product_name: String(selected.productNameEn || editTitle),
      cj_category_id: selected.categoryId ? String(selected.categoryId) : null,
      cj_sell_price: calcCost,
      title: editTitle,
      short_description: editSeoDesc || editDesc.slice(0, 200),
      description: editDesc,
      cost_price: calcCost,
      shipping_estimate_cost: calcShip,
      ad_allowance: calcAd,
      payment_fee_estimate: pricing.paymentFee,
      selling_price: pricing.sellingPrice,
      compare_at_price: Math.round(pricing.sellingPrice * 1.25 * 100) / 100,
      status,
      is_new_arrival: true,
      tags: editTags.split(',').map((t) => t.trim()).filter(Boolean),
      seo_title: editSeoTitle,
      seo_description: editSeoDesc,
      images: Array.from(new Set(rawImages)).slice(0, 10).map((url, idx) => ({ url, is_primary: idx === 0 })),
      variants: variants.slice(0, 25).map((v) => ({
        title: String(v.variantNameEn || v.variantKey || v.variantSku || 'Standard'),
        sku: v.variantSku ? String(v.variantSku) : null,
        cj_vid: v.vid ? String(v.vid) : null,
        image_url: typeof v.variantImage === 'string' ? v.variantImage : null,
        cost_price: Number(v.variantSellPrice || calcCost),
        selling_price: pricing.sellingPrice,
        weight_grams: v.variantWeight ? Math.round(Number(v.variantWeight)) : null,
        stock_quantity: 0,
      })),
    };

    const res = await apiFetch('/api/cj/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setImportMsg(res.ok ? { ok: true, text: `Imported as ${status.toUpperCase()}: ${data.product.title}` } : { ok: false, text: data.error || 'Import failed' });
    setImporting(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">CJ Product Importer</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Search the official CJdropshipping API 2.0 catalog, calculate live shipping & real net profit, and import as Draft for review.
          </p>
        </div>
        <button type="button" onClick={handleTest} className="btn-outline text-xs">
          <Globe className="h-4 w-4" /> Test CJ Connection
        </button>
      </div>

      {connStatus && (
        <div className="rounded-2xl border border-blue-200 bg-brand-blue-light p-3.5 text-xs font-semibold text-brand-blue">
          {connStatus}
        </div>
      )}

      {/* Search Form */}
      <form onSubmit={handleSearch} className="rounded-3xl border border-gray-100 bg-white p-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Search CJdropshipping products (e.g. smart lamp, car vacuum)..." className="input-field pl-9" />
        </div>
        <select value={countryCode} onChange={(e) => setCountryCode(e.target.value)} className="input-field sm:w-44">
          <option value="">All Warehouses</option>
          <option value="US">US Warehouse</option>
          <option value="CN">China Warehouse</option>
          <option value="GB">UK Warehouse</option>
        </select>
        <button type="submit" disabled={searching} className="btn-primary shrink-0">
          {searching ? 'Searching...' : 'Search CJ'}
        </button>
      </form>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-900">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Search Results */}
        <div className="lg:col-span-5 space-y-3">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-gray-500">
            Supplier Results ({results.length})
          </h2>
          {results.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center text-xs text-gray-500">
              Connect <code>CJ_API_KEY</code> in your environment variables and search above to browse live CJdropshipping products.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
              {results.map((item, i) => {
                const pid = item.pid || item.id || String(i);
                const img = item.bigImage || item.productImage;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => handleSelectProduct(item)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 text-left transition hover:border-brand-blue"
                  >
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                      {img && <img src={img} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-brand-ink">{item.nameEn || item.productNameEn}</p>
                      <p className="mt-1 text-xs font-semibold text-brand-blue">Supplier: ${String(item.sellPrice || '—')}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Automatic Pricing Calculator & Import Editor */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl border border-gray-100 bg-white p-6 space-y-5 shadow-sm">
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Calculator className="h-5 w-5 text-brand-blue" /> Automatic Pricing Calculator
            </h2>
            <p className="text-xs text-gray-500">
              Formula: <code>Selling Price = Product Cost + Shipping + Payment Fees + Ad Allowance + Desired Profit</code>
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="text-[11px] font-semibold text-gray-600">Supplier Cost ($)</label><input type="number" step="0.01" value={calcCost} onChange={(e) => setCalcCost(Number(e.target.value))} className="input-field mt-1" /></div>
              <div><label className="text-[11px] font-semibold text-gray-600">Shipping Cost ($)</label><input type="number" step="0.01" value={calcShip} onChange={(e) => setCalcShip(Number(e.target.value))} className="input-field mt-1" /></div>
              <div><label className="text-[11px] font-semibold text-gray-600">Ad Allowance ($)</label><input type="number" step="0.01" value={calcAd} onChange={(e) => setCalcAd(Number(e.target.value))} className="input-field mt-1" /></div>
              <div><label className="text-[11px] font-semibold text-gray-600">Gateway Fee (%)</label><input type="number" step="0.1" value={calcFeePct} onChange={(e) => setCalcFeePct(Number(e.target.value))} className="input-field mt-1" /></div>
              <div><label className="text-[11px] font-semibold text-gray-600">Gateway Fixed ($)</label><input type="number" step="0.01" value={calcFeeFixed} onChange={(e) => setCalcFeeFixed(Number(e.target.value))} className="input-field mt-1" /></div>
              <div>
                <label className="text-[11px] font-semibold text-gray-600">Profit Mode</label>
                <select value={profitMode} onChange={(e) => setProfitMode(e.target.value as 'fixed' | 'margin_percent')} className="input-field mt-1">
                  <option value="margin_percent">% Net Margin</option>
                  <option value="fixed">Fixed $ Profit</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-gray-600">
                Target {profitMode === 'fixed' ? 'Net Profit ($)' : 'Net Margin (%)'}
              </label>
              <input type="number" step="0.5" value={desiredProfit} onChange={(e) => setDesiredProfit(Number(e.target.value))} className="input-field mt-1 max-w-[180px]" />
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-brand-surface p-4 text-xs sm:grid-cols-4">
              <div><span className="text-gray-500">Total Cost</span><p className="font-bold text-sm mt-0.5">{formatMoney(pricing.estimatedTotalCost, 'USD')}</p></div>
              <div><span className="text-gray-500">Selling Price</span><p className="font-display font-extrabold text-base text-brand-blue mt-0.5">{formatMoney(pricing.sellingPrice, 'USD')}</p></div>
              <div><span className="text-gray-500">Gross Margin</span><p className="font-bold text-sm mt-0.5">{pricing.grossMarginPercent}%</p></div>
              <div><span className="text-gray-500">Est. Net Profit</span><p className={`font-display font-extrabold text-base mt-0.5 ${pricing.isProfitable ? 'text-emerald-600' : 'text-rose-600'}`}>{formatMoney(pricing.estimatedNetProfit, 'USD')}</p></div>
            </div>
          </div>

          {selected && (
            <div className="rounded-3xl border border-gray-100 bg-white p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold">Import Editor (Draft Safe)</h2>
                <div className="flex items-center gap-2">
                  <select value={freightCountry} onChange={(e) => setFreightCountry(e.target.value)} className="input-field py-1.5 text-xs w-28">
                    {TARGET_COUNTRIES.slice(0, 6).map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
                  </select>
                  <button type="button" onClick={handleCalcFreight} className="btn-outline py-1.5 text-xs">
                    <Truck className="h-3.5 w-3.5" /> Quote Freight
                  </button>
                </div>
              </div>

              {freightOptions.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {freightOptions.slice(0, 4).map((f) => (
                    <button key={f.logisticName} type="button" onClick={() => setCalcShip(Number(f.logisticPrice))} className="rounded-lg border border-blue-200 bg-brand-blue-light px-2.5 py-1 text-[11px] font-semibold text-brand-blue">
                      {f.logisticName}: ${f.logisticPrice} ({f.logisticAging})
                    </button>
                  ))}
                </div>
              )}

              <div><label className="text-xs font-semibold text-gray-700">Store Product Title</label><input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="input-field mt-1" /></div>
              <div><label className="text-xs font-semibold text-gray-700">Description</label><textarea rows={4} value={editDesc} onChange={(e) => setEditDesc(e.target.value)} className="input-field mt-1" /></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className="text-xs font-semibold text-gray-700">SEO Title</label><input value={editSeoTitle} onChange={(e) => setEditSeoTitle(e.target.value)} className="input-field mt-1" /></div>
                <div><label className="text-xs font-semibold text-gray-700">Tags (comma separated)</label><input value={editTags} onChange={(e) => setEditTags(e.target.value)} className="input-field mt-1" /></div>
              </div>
              <div><label className="text-xs font-semibold text-gray-700">SEO Description</label><input value={editSeoDesc} onChange={(e) => setEditSeoDesc(e.target.value)} className="input-field mt-1" /></div>

              {importMsg && (
                <div className={`flex items-center gap-2 rounded-xl p-3 text-xs font-medium ${importMsg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                  {importMsg.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                  {importMsg.text}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button type="button" disabled={importing} onClick={() => handleImport('draft')} className="btn-primary flex-1">
                  <Download className="h-4 w-4" /> Import as Draft (Recommended)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
