'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  Globe,
  ShoppingCart,
  Users,
  CreditCard,
  RotateCcw,
  Truck,
  FolderTree,
  Megaphone,
  BarChart3,
  Settings,
  Plug,
  Menu,
  X,
  ArrowLeft,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Products', icon: Package },
  { href: '/admin/products/add', label: 'Add Product', icon: PlusCircle },
  { href: '/admin/cj-importer', label: 'CJ Product Importer', icon: Globe },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/admin/customers', label: 'Customers & Support', icon: Users },
  { href: '/admin/payments', label: 'Payments', icon: CreditCard },
  { href: '/admin/refunds', label: 'Refunds', icon: RotateCcw },
  { href: '/admin/shipments', label: 'Shipments', icon: Truck },
  { href: '/admin/categories', label: 'Categories', icon: FolderTree },
  { href: '/admin/marketing', label: 'Marketing & Coupons', icon: Megaphone },
  { href: '/admin/analytics', label: 'Analytics & Profit', icon: BarChart3 },
  { href: '/admin/settings', label: 'Store Settings', icon: Settings },
  { href: '/admin/integrations', label: 'Integrations', icon: Plug },
];

export function AdminShell({
  children,
  adminEmail,
  adminRole,
}: {
  children: React.ReactNode;
  adminEmail?: string;
  adminRole?: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-brand-ink text-white">
      <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
        <Link href="/admin" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue font-display font-black text-xs">
            ID
          </div>
          <span className="font-display text-base font-extrabold tracking-tight">
            IN DEMAND <span className="text-brand-orange text-[10px] font-bold uppercase ml-1">Admin</span>
          </span>
        </Link>
        <button type="button" onClick={() => setOpen(false)} className="lg:hidden text-gray-400">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                active
                  ? 'bg-brand-blue text-white'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4 space-y-2 text-xs">
        {adminEmail && (
          <div className="truncate text-gray-400">
            <span className="block font-semibold text-white truncate">{adminEmail}</span>
            <span className="uppercase tracking-wider text-[10px] text-brand-blue">{adminRole}</span>
          </div>
        )}
        <Link href="/" className="flex items-center gap-2 text-gray-400 hover:text-white pt-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Storefront
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-brand-surface">
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64">{sidebarContent}</div>
          <div className="flex-1 bg-black/50" onClick={() => setOpen(false)} />
        </div>
      )}

      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="lg:hidden rounded-lg p-2 text-gray-700 hover:bg-gray-100"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-xs font-semibold text-gray-500 hidden sm:inline">
            International Dropshipping Operations Console
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <Link href="/admin/cj-importer" className="btn-primary py-1.5 px-3 text-xs">
              Import from CJ
            </Link>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-full overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
