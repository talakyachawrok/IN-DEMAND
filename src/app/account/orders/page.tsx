import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { StoreShell } from '@/frontend/components/layout/StoreShell';
import { getCurrentUser } from '@/backend/security/auth';
import { createServerSupabaseClient } from '@/backend/supabase/server';
import { formatMoney } from '@/lib/currency';
import { formatDate } from '@/lib/utils';
import { ORDER_STATUS_META } from '@/lib/constants';
import { OrderStatus } from '@/types';

export const dynamic = 'force-dynamic';

export default async function AccountOrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/account/orders');

  const supabase = await createServerSupabaseClient();
  const { data: orders } = supabase
    ? await supabase.from('orders').select('*, items:order_items(*)').eq('user_id', user.userId).order('created_at', { ascending: false })
    : { data: [] };

  return (
    <StoreShell>
      <div className="container-app py-12 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-3xl font-extrabold">Order History</h1>
          <Link href="/account" className="btn-outline text-xs">← Back to Account</Link>
        </div>
        {!orders || orders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-gray-200 bg-brand-surface p-12 text-center">
            <p className="font-display font-bold">No orders yet</p>
            <Link href="/shop" className="btn-primary mt-4">Start Shopping</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((o) => (
              <div key={o.id} className="rounded-2xl border border-gray-100 bg-white p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-sm">{o.order_number}</span>
                    <span className="ml-3 text-xs text-gray-500">{formatDate(o.created_at)}</span>
                  </div>
                  <span className={`rounded-full px-3 py-0.5 text-xs font-bold ${ORDER_STATUS_META[o.order_status as OrderStatus]?.color || 'bg-gray-100'}`}>
                    {ORDER_STATUS_META[o.order_status as OrderStatus]?.label || o.order_status}
                  </span>
                </div>
                <div className="flex justify-between text-sm pt-2 border-t border-gray-100">
                  <span className="text-gray-600">{(o.items || []).length} item(s)</span>
                  <span className="font-display font-extrabold">{formatMoney(Number(o.display_total), o.display_currency)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </StoreShell>
  );
}
