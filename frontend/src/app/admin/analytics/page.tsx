'use client';

import { apiFetch } from '@/lib/api';

import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { formatMoney } from '@/lib/currency';

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<{
    kpis: { totalSales: number; paymentFees: number; adExpenses: number; totalRefunds: number; estimatedProfit: number };
    chartData: Array<{ date: string; sales: number; profit: number; orders: number }>;
  } | null>(null);

  useEffect(() => {
    apiFetch('/api/admin/overview').then((r) => r.json()).then(setData);
  }, []);

  const k = data?.kpis;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Analytics & True Profit</h1>
        <p className="text-sm text-gray-500 mt-0.5">Orders are never counted profitable until supplier cost, shipping, gateway fees, ad spend, and refunds are included.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-gray-100 bg-white p-4"><p className="text-xs text-gray-500">Gross Revenue</p><p className="font-display text-xl font-extrabold mt-1">{formatMoney(k?.totalSales || 0, 'USD')}</p></div>
        <div className="rounded-2xl border border-gray-100 bg-white p-4"><p className="text-xs text-gray-500">Payment Fees</p><p className="font-display text-xl font-extrabold mt-1 text-amber-600">{formatMoney(k?.paymentFees || 0, 'USD')}</p></div>
        <div className="rounded-2xl border border-gray-100 bg-white p-4"><p className="text-xs text-gray-500">Ad Allocation</p><p className="font-display text-xl font-extrabold mt-1 text-orange-600">{formatMoney(k?.adExpenses || 0, 'USD')}</p></div>
        <div className="rounded-2xl border border-gray-100 bg-white p-4"><p className="text-xs text-gray-500">Refunds</p><p className="font-display text-xl font-extrabold mt-1 text-rose-600">{formatMoney(k?.totalRefunds || 0, 'USD')}</p></div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4"><p className="text-xs text-emerald-700 font-semibold">Net Profit</p><p className="font-display text-xl font-extrabold mt-1 text-emerald-800">{formatMoney(k?.estimatedProfit || 0, 'USD')}</p></div>
      </div>

      <div className="rounded-3xl border border-gray-100 bg-white p-6">
        <h2 className="font-display text-lg font-bold mb-4">Daily Order Volume</h2>
        {data?.chartData && data.chartData.length > 0 ? (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="orders" name="Paid Orders" fill="#0066FF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-gray-400">No paid order data yet.</p>
        )}
      </div>
    </div>
  );
}
