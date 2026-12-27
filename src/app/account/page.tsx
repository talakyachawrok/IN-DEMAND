import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Package, User, Heart, Truck } from 'lucide-react';
import { StoreShell } from '@/frontend/components/layout/StoreShell';
import { getCurrentUser } from '@/backend/security/auth';
import { createServerSupabaseClient } from '@/backend/supabase/server';
import { formatMoney } from '@/lib/currency';
import { ORDER_STATUS_META } from '@/lib/constants';
import { OrderStatus } from '@/types';

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/account');

  const supabase = await createServerSupabaseClient();
  const { data: orders } = supabase
    ? await supabase.from('orders').select('id, order_number, order_status, display_total, display_currency, created_at').eq('user_id', user.userId).order('created_at', { ascending: false }).limit(5)
    : { data: [] };

  return (
    <StoreShell>
      <div className="container-app py-12 space-y-8">
        <div>
          <h1 className="font-display text-3xl font-extrabold">My Account</h1>
          <p className="text-sm text-gray-600 mt-1">Signed in as {user.email}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { href: '/account/orders', icon: Package, label: 'Order History', desc: 'View past & active orders' },
            { href: '/account/profile', icon: User, label: 'Profile & Addresses', desc: 'Manage account details' },
            { href: '/wishlist', icon: Heart, label: 'Wishlist', desc: 'Your saved products' },
            { href: '/track-order', icon: Truck, label: 'Track Shipment', desc: 'Verified carrier status' },
          ].map((item) => (
            <Link key={item.href} href={item.href} className="card-premium p-5 flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-blue-light text-brand-blue shrink-0">
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-sm">{item.label}</h2>
                <p className="text-xs text-gray-500 mt-0.5">{item.desc}</p>
              </div>
            </Link>
          ))}
        </div>

        <div className="rounded-3xl border border-gray-100 bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold">Recent Orders</h2>
            <Link href="/account/orders" className="text-xs font-semibold text-brand-blue hover:underline">View All</Link>
          </div>
          {!orders || orders.length === 0 ? (
            <p className="text-sm text-gray-500">You have not placed any orders yet.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {orders.map((o) => (
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <span className="font-bold font-mono">{o.order_number}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ORDER_STATUS_META[o.order_status as OrderStatus]?.color || 'bg-gray-100'}`}>
                    {ORDER_STATUS_META[o.order_status as OrderStatus]?.label || o.order_status}
                  </span>
                  <span className="font-bold">{formatMoney(Number(o.display_total), o.display_currency)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </StoreShell>
  );
}
