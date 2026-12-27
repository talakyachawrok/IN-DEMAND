'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { StoreShell } from '@/frontend/components/layout/StoreShell';
import { useStore } from '@/frontend/components/providers/StoreProvider';

export default function CartPage() {
  const { cart, cartSubtotalUsd, formatPrice, updateCartQty, removeFromCart } = useStore();

  return (
    <StoreShell>
      <div className="container-app py-12">
        <h1 className="font-display text-3xl font-extrabold mb-8">Shopping Cart</h1>

        {cart.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-gray-200 bg-brand-surface p-14 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-gray-300 mb-3" />
            <h2 className="font-display text-xl font-bold">Your cart is empty</h2>
            <p className="mt-1 text-sm text-gray-500">Discover trending products built for smarter living.</p>
            <Link href="/shop" className="btn-primary mt-6">Browse Store</Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-4">
              {cart.map((item) => (
                <div key={item.key} className="flex gap-5 rounded-2xl border border-gray-100 bg-white p-4">
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                    {item.imageUrl && (
                      <Image src={item.imageUrl} alt={item.title} fill className="object-cover" sizes="96px" />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between gap-3">
                      <Link href={`/product/${item.slug}`} className="font-display font-bold text-brand-ink hover:text-brand-blue">
                        {item.title}
                      </Link>
                      <button type="button" onClick={() => removeFromCart(item.key)} className="text-gray-400 hover:text-rose-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {item.variantTitle && <p className="text-xs text-gray-500 mt-0.5">{item.variantTitle}</p>}
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="inline-flex items-center rounded-xl border border-gray-200">
                        <button type="button" onClick={() => updateCartQty(item.key, item.quantity - 1)} className="p-2 text-gray-600">
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-3 text-sm font-semibold">{item.quantity}</span>
                        <button type="button" onClick={() => updateCartQty(item.key, item.quantity + 1)} className="p-2 text-gray-600">
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="font-display text-lg font-extrabold">{formatPrice(item.unitPrice * item.quantity)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-3xl border border-gray-100 bg-brand-surface p-6 space-y-4 sticky top-24">
                <h2 className="font-display text-xl font-bold">Order Summary</h2>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-bold">{formatPrice(cartSubtotalUsd)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Shipping</span>
                  <span className="text-gray-500">Calculated at checkout</span>
                </div>
                <div className="border-t border-gray-200 pt-4 flex justify-between">
                  <span className="font-bold">Estimated Total</span>
                  <span className="font-display text-xl font-extrabold">{formatPrice(cartSubtotalUsd)}</span>
                </div>
                <Link href="/checkout" className="btn-primary w-full py-3.5">
                  Proceed to Checkout <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </StoreShell>
  );
}
