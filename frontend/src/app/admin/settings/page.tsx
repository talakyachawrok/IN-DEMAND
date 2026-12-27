'use client';

import { apiFetch } from '@/lib/api';

import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';

export default function AdminSettingsPage() {
  const [taxCfg, setTaxCfg] = useState({
    tax_enabled: false,
    default_tax_rate_percent: 0,
    legal_entity_name: '',
    gst_number: '',
    lut_number: '',
    iec_code: '',
    invoice_prefix: 'IND',
  });
  const [shipCfg, setShipCfg] = useState({
    free_shipping_threshold_usd: 75,
    default_flat_rate_usd: 6.95,
  });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiFetch('/api/admin/settings')
      .then((r) => r.json())
      .then((d) => {
        if (d.settings?.tax_compliance) setTaxCfg((p) => ({ ...p, ...d.settings.tax_compliance }));
        if (d.settings?.shipping) setShipCfg((p) => ({ ...p, ...d.settings.shipping }));
      });
  }, []);

  const save = async (key: string, value: Record<string, unknown>) => {
    const res = await apiFetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, value }),
    });
    setMsg(res.ok ? `Saved ${key} settings.` : 'Could not save settings.');
  };

  return (
    <div className="max-w-3xl space-y-8">
      <h1 className="font-display text-2xl font-extrabold">Store Settings & Compliance</h1>
      {msg && <div className="rounded-xl bg-brand-blue-light px-4 py-2.5 text-xs font-semibold text-brand-blue">{msg}</div>}

      <div className="rounded-3xl border border-gray-100 bg-white p-6 space-y-4">
        <h2 className="font-display text-lg font-bold">Shipping Configuration</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="text-xs font-semibold">Free Shipping Threshold (USD)</label><input type="number" value={shipCfg.free_shipping_threshold_usd} onChange={(e) => setShipCfg({ ...shipCfg, free_shipping_threshold_usd: Number(e.target.value) })} className="input-field mt-1" /></div>
          <div><label className="text-xs font-semibold">Default Flat Rate (USD)</label><input type="number" step="0.01" value={shipCfg.default_flat_rate_usd} onChange={(e) => setShipCfg({ ...shipCfg, default_flat_rate_usd: Number(e.target.value) })} className="input-field mt-1" /></div>
        </div>
        <button type="button" onClick={() => save('shipping', shipCfg)} className="btn-primary text-xs"><Save className="h-3.5 w-3.5" /> Save Shipping</button>
      </div>

      <div className="rounded-3xl border border-gray-100 bg-white p-6 space-y-4">
        <h2 className="font-display text-lg font-bold">Tax, Indian GST, LUT & Export Documentation</h2>
        <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
          Do not assume automatic compliance with Indian GST, export rules, FEMA, or destination-country VAT/sales tax. Configure these fields only after consulting a qualified chartered accountant / tax advisor.
        </p>
        <label className="inline-flex items-center gap-2 text-xs font-semibold">
          <input type="checkbox" checked={taxCfg.tax_enabled} onChange={(e) => setTaxCfg({ ...taxCfg, tax_enabled: e.target.checked })} /> Enable Checkout Tax Calculation
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="text-xs font-semibold">Legal Entity Name</label><input value={taxCfg.legal_entity_name} onChange={(e) => setTaxCfg({ ...taxCfg, legal_entity_name: e.target.value })} className="input-field mt-1" /></div>
          <div><label className="text-xs font-semibold">Invoice Prefix</label><input value={taxCfg.invoice_prefix} onChange={(e) => setTaxCfg({ ...taxCfg, invoice_prefix: e.target.value })} className="input-field mt-1" /></div>
          <div><label className="text-xs font-semibold">GSTIN (optional)</label><input value={taxCfg.gst_number} onChange={(e) => setTaxCfg({ ...taxCfg, gst_number: e.target.value })} className="input-field mt-1" /></div>
          <div><label className="text-xs font-semibold">LUT Number (Zero-Rated Exports)</label><input value={taxCfg.lut_number} onChange={(e) => setTaxCfg({ ...taxCfg, lut_number: e.target.value })} className="input-field mt-1" /></div>
          <div><label className="text-xs font-semibold">IEC Code (optional)</label><input value={taxCfg.iec_code} onChange={(e) => setTaxCfg({ ...taxCfg, iec_code: e.target.value })} className="input-field mt-1" /></div>
          <div><label className="text-xs font-semibold">Default Tax Rate (%)</label><input type="number" step="0.1" value={taxCfg.default_tax_rate_percent} onChange={(e) => setTaxCfg({ ...taxCfg, default_tax_rate_percent: Number(e.target.value) })} className="input-field mt-1" /></div>
        </div>
        <button type="button" onClick={() => save('tax_compliance', taxCfg)} className="btn-primary text-xs"><Save className="h-3.5 w-3.5" /> Save Tax & Compliance</button>
      </div>
    </div>
  );
}
