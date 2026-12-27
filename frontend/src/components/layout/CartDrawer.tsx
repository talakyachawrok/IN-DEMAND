'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    cartSubtotalUsd,
    formatPrice,
    updateCartQty,
    removeFromCart,
  } = useStore();

  if (!cartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-brand-ink/40 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-brand-border px-7 py-5">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em]">
              Shopping Bag ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="rounded-full p-1.5 text-brand-muted hover:bg-brand-surface hover:text-brand-ink transition-colors"
            aria-label="Close bag"
          >
            <X className="h-5 w-5 stroke-[1.5]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-7 py-4">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-brand-surface">
                <ShoppingBag className="h-6 w-6 stroke-[1.4] text-brand-muted" />
              </div>
              <p className="font-serif italic text-2xl text-brand-ink">Your bag is empty</p>
              <p className="mt-2 max-w-xs text-sm text-brand-muted">
                Explore thoughtfully curated objects designed for smarter living.
              </p>
              <Link
                href="/shop"
                onClick={() => setCartOpen(false)}
                className="btn-primary mt-7"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-brand-border/80">
              {cart.map((item) => (
                <li key={item.key} className="flex gap-4 py-5">
                  <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-brand-surface">
                    {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
                        alt={item.title}
                        fill
                        className="object-cover"
                        sizes="80px"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[10px] uppercase tracking-wider text-brand-subtle">
                        No img
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={() => setCartOpen(false)}
                        className="text-sm font-medium text-brand-ink hover:underline underline-offset-4 line-clamp-2"
                      >
                        {item.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        className="text-brand-subtle hover:text-brand-ink transition-colors"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4 stroke-[1.5]" />
                      </button>
                    </div>
                    {item.variantTitle && (
                      <span className="mt-0.5 text-xs text-brand-muted">{item.variantTitle}</span>
                    )}
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="inline-flex items-center rounded-full border border-brand-border">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity - 1)}
                          className="p-2 text-brand-muted hover:text-brand-ink"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-2.5 text-xs font-medium">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity + 1)}
                          className="p-2 text-brand-muted hover:text-brand-ink"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-brand-ink">
                        {formatPrice(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-brand-border bg-brand-surface px-7 py-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.12em] text-brand-muted font-medium">
                Estimated Subtotal
              </span>
              <span className="font-display text-lg font-bold text-brand-ink">
                {formatPrice(cartSubtotalUsd)}
              </span>
            </div>
            <p className="text-xs text-brand-muted leading-relaxed">
              Shipping rates, applicable taxes, and exact settlement currency are calculated at checkout.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <Link href="/cart" onClick={() => setCartOpen(false)} className="btn-outline w-full">
                View Bag
              </Link>
              <Link href="/checkout" onClick={() => setCartOpen(false)} className="btn-primary w-full">
                Checkout <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
