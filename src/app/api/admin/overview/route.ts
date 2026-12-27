import { NextResponse } from 'next/server';
import { requireAdmin } from '@/backend/security/auth';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { getIntegrationStatus } from '@/backend/config/env';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const admin = createAdminSupabaseClient();
  const integrations = getIntegrationStatus();

  if (!admin) {
    return NextResponse.json({
      configured: false,
      integrations,
      kpis: { totalSales: 0, totalOrders: 0, totalCustomers: 0, totalProducts: 0, pendingOrders: 0, deliveredOrders: 0, totalRefunds: 0, estimatedProfit: 0, adExpenses: 0, paymentFees: 0 },
      chartData: [],
      recentOrders: [],
    });
  }

  const [ordersRes, customersRes, productsRes, refundsRes, ticketsRes] = await Promise.all([
    admin.from('orders').select('id, order_number, customer_name, customer_email, total_amount, payment_status, order_status, fulfillment_status, supplier_product_cost, supplier_shipping_cost, payment_gateway_fee, ad_spend_allocation, estimated_net_profit, created_at').order('created_at', { ascending: false }).limit(500),
    admin.from('customer_profiles').select('id', { count: 'exact', head: true }),
    admin.from('products').select('id', { count: 'exact', head: true }),
    admin.from('refunds').select('amount, status'),
    admin.from('support_tickets').select('id', { count: 'exact', head: true }).eq('status', 'open'),
  ]);

  const orders = ordersRes.data || [];
  const paidOrders = orders.filter((o) => o.payment_status === 'paid' || o.payment_status === 'partially_refunded');
  const totalSales = paidOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
  const paymentFees = paidOrders.reduce((s, o) => s + Number(o.payment_gateway_fee || 0), 0);
  const adExpenses = paidOrders.reduce((s, o) => s + Number(o.ad_spend_allocation || 0), 0);
  const totalRefunds = (refundsRes.data || []).filter((r) => r.status === 'succeeded').reduce((s, r) => s + Number(r.amount || 0), 0);
  const estimatedProfit = paidOrders.reduce((s, o) => s + Number(o.estimated_net_profit || 0), 0) - totalRefunds;

  const byDate = new Map<string, { date: string; sales: number; profit: number; orders: number }>();
  for (const o of paidOrders) {
    const day = o.created_at.slice(0, 10);
    const cur = byDate.get(day) || { date: day, sales: 0, profit: 0, orders: 0 };
    cur.sales = Math.round((cur.sales + Number(o.total_amount || 0)) * 100) / 100;
    cur.profit = Math.round((cur.profit + Number(o.estimated_net_profit || 0)) * 100) / 100;
    cur.orders += 1;
    byDate.set(day, cur);
  }

  return NextResponse.json({
    configured: true,
    integrations,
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
      openTickets: ticketsRes.count || 0,
    },
    chartData: Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date)).slice(-30),
    recentOrders: orders.slice(0, 8),
  });
}
