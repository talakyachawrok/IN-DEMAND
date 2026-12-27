'use client';

import { apiFetch } from '@/lib/api';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  DollarSign,
  ShoppingCart,
  Users,
  Package,
  Clock,
  CheckCircle2,
  RotateCcw,
  TrendingUp,
  CreditCard,
  Megaphone,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { formatMoney } from '@/lib/currency';
import { ORDER_STATUS_META } from '@/lib/constants';
import { OrderStatus } from '@/types';

interface OverviewData {
  configured: boolean;
  kpis: {
    totalSales: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    pendingOrders: number;
    deliveredOrders: number;
    totalRefunds: number;
    estimatedProfit: number;
    adExpenses: number;
    paymentFees: number;
    openTickets?: number;
  };
  chartData: Array<{ date: string; sales: number; profit: number; orders: number }>;
  recentOrders: Array<{
    id: string;
    order_number: string;
    customer_name: string;
    total_amount: number;
    order_status: OrderStatus;
    payment_status: string;
    created_at: string;
  }>;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/admin/overview')
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-sm text-gray-500">Loading dashboard metrics...</div>;
  }

  const k = data?.kpis;
  const stats = [
    { label: 'Total Sales', value: formatMoney(k?.totalSales || 0, 'USD'), icon: DollarSign, tone: 'text-brand-blue bg-brand-blue-light' },
    { label: 'Estimated Net Profit', value: formatMoney(k?.estimatedProfit || 0, 'USD'), icon: TrendingUp, tone: 'text-emerald-700 bg-emerald-50' },
    { label: 'Total Orders', value: String(k?.totalOrders || 0), icon: ShoppingCart, tone: 'text-indigo-700 bg-indigo-50' },
    { label: 'Pending Orders', value: String(k?.pendingOrders || 0), icon: Clock, tone: 'text-amber-700 bg-amber-50' },
    { label: 'Delivered Orders', value: String(k?.deliveredOrders || 0), icon: CheckCircle2, tone: 'text-emerald-700 bg-emerald-50' },
    { label: 'Customers', value: String(k?.totalCustomers || 0), icon: Users, tone: 'text-sky-700 bg-sky-50' },
    { label: 'Products', value: String(k?.totalProducts || 0), icon: Package, tone: 'text-violet-700 bg-violet-50' },
    { label: 'Refunds', value: formatMoney(k?.totalRefunds || 0, 'USD'), icon: RotateCcw, tone: 'text-rose-700 bg-rose-50' },
    { label: 'Payment Fees', value: formatMoney(k?.paymentFees || 0, 'USD'), icon: CreditCard, tone: 'text-gray-700 bg-gray-100' },
    { label: 'Ad Allowances', value: formatMoney(k?.adExpenses || 0, 'USD'), icon: Megaphone, tone: 'text-orange-700 bg-orange-50' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Store Overview</h1>
          <p className="text-sm text-gray-500 mt-0.5">Real-time revenue, orders, expenses, and net profit metrics (base USD).</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/cj-importer" className="btn-primary text-xs">CJ Product Importer</Link>
          <Link href="/admin/orders" className="btn-outline text-xs">Manage Orders</Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
            <div className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl ${s.tone}`}>
              <s.icon className="h-4 w-4" />
            </div>
            <p className="text-xs font-medium text-gray-500">{s.label}</p>
            <p className="mt-1 font-display text-xl font-extrabold text-brand-ink">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Sales & Profit Chart */}
      <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="font-display text-lg font-bold mb-4">Sales & Estimated Profit Trend</h2>
        {data?.chartData && data.chartData.length > 0 ? (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="sales" name="Sales ($)" stroke="#0066FF" fill="#E6F0FF" strokeWidth={2} />
                <Area type="monotone" dataKey="profit" name="Net Profit ($)" stroke="#10B981" fill="#D1FAE5" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="py-12 text-center text-sm text-gray-400">
            No paid order history yet. Charts automatically populate from verified paid orders.
          </p>
        )}
      </div>

      {/* Recent Orders */}
      <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold">Recent Orders</h2>
          <Link href="/admin/orders" className="text-xs font-semibold text-brand-blue hover:underline">View All →</Link>
        </div>
        {!data?.recentOrders || data.recentOrders.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-400">No orders recorded yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-xs uppercase text-gray-400">
                <th className="py-2 pr-4">Order</th>
                <th className="py-2 pr-4">Customer</th>
                <th className="py-2 pr-4">Payment</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {data.recentOrders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 pr-4 font-mono text-xs font-bold">{o.order_number}</td>
                  <td className="py-3 pr-4">{o.customer_name}</td>
                  <td className="py-3 pr-4 uppercase text-xs font-semibold">{o.payment_status}</td>
                  <td className="py-3 pr-4">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${ORDER_STATUS_META[o.order_status]?.color || 'bg-gray-100'}`}>
                      {ORDER_STATUS_META[o.order_status]?.label || o.order_status}
                    </span>
                  </td>
                  <td className="py-3 text-right font-bold">{formatMoney(Number(o.total_amount), 'USD')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
