'use client';

import { apiFetch } from '@/lib/api';

import React, { useEffect, useState } from 'react';
import { Truck } from 'lucide-react';
import { OrderRecord } from '@/types';

export default function AdminShipmentsPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  useEffect(() => {
    apiFetch('/api/admin/orders').then((r) => r.json()).then((d) => setOrders(d.orders || []));
  }, []);

  const shipped = orders.filter((o) => o.cj_order_id || (o.shipments && o.shipments.length > 0));

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-extrabold">Shipments & Tracking</h1>
      <div className="rounded-3xl border border-gray-100 bg-white p-6">
        {shipped.length === 0 ? (
          <div className="py-12 text-center text-sm text-gray-400">
            <Truck className="mx-auto h-8 w-8 text-gray-300 mb-2" />
            No active shipments yet. Submitted CJ orders and tracking numbers appear here automatically.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {shipped.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <span className="font-mono font-bold">{o.order_number}</span>
                  <span className="ml-3 text-xs text-gray-500">{o.shipping_country_code}</span>
                </div>
                <span className="font-mono text-xs text-brand-blue">
                  {o.shipments?.[0]?.tracking_number || `CJ Order: ${o.cj_order_id} (awaiting tracking)`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
