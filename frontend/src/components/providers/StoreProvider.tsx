'use client';

import { apiFetch } from '@/lib/api';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { CartItem, CurrencyCode } from '@/types';
import { DEFAULT_EXCHANGE_RATES, formatPriceFromUSD, isSupportedCurrency } from '@/lib/currency';

interface StoreContextValue {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  rates: Record<CurrencyCode, number>;
  ratesProvider: string;
  ratesUpdatedAt: string | null;
  formatPrice: (amountUsd: number) => string;

  cart: CartItem[];
  cartCount: number;
  cartSubtotalUsd: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: Omit<CartItem, 'key'>) => void;
  updateCartQty: (key: string, qty: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;

  wishlistIds: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_KEY = 'indemand_cart_v1';
const WISH_KEY = 'indemand_wishlist_v1';
const CURRENCY_KEY = 'indemand_currency_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>('USD');
  const [rates, setRates] = useState<Record<CurrencyCode, number>>(DEFAULT_EXCHANGE_RATES);
  const [ratesProvider, setRatesProvider] = useState('reference');
  const [ratesUpdatedAt, setRatesUpdatedAt] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_KEY);
      if (savedCart) setCart(JSON.parse(savedCart));
      const savedWish = localStorage.getItem(WISH_KEY);
      if (savedWish) setWishlistIds(JSON.parse(savedWish));
      const savedCurr = localStorage.getItem(CURRENCY_KEY);
      if (savedCurr && isSupportedCurrency(savedCurr)) setCurrencyState(savedCurr);
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  // Fetch live exchange rates once on mount
  useEffect(() => {
    let active = true;
    apiFetch('/api/currency')
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data?.rates) return;
        setRates(data.rates);
        setRatesProvider(data.provider || 'live');
        setRatesUpdatedAt(data.updatedAt || null);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {}
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISH_KEY, JSON.stringify(wishlistIds));
    } catch {}
  }, [wishlistIds, hydrated]);

  const setCurrency = useCallback((c: CurrencyCode) => {
    setCurrencyState(c);
    try {
      localStorage.setItem(CURRENCY_KEY, c);
      document.cookie = `indemand_currency=${c};path=/;max-age=31536000;SameSite=Lax`;
    } catch {}
  }, []);

  const formatPrice = useCallback(
    (amountUsd: number) => formatPriceFromUSD(amountUsd, currency, rates),
    [currency, rates]
  );

  const addToCart = useCallback((item: Omit<CartItem, 'key'>) => {
    const key = `${item.productId}::${item.variantId || 'default'}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        const nextQty = Math.min(item.maxStock > 0 ? item.maxStock : 20, existing.quantity + item.quantity);
        return prev.map((i) => (i.key === key ? { ...i, quantity: nextQty } : i));
      }
      return [...prev, { ...item, key }];
    });
    setCartOpen(true);
  }, []);

  const updateCartQty = useCallback((key: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.key === key
          ? { ...i, quantity: Math.min(i.maxStock > 0 ? i.maxStock : 20, qty) }
          : i
      )
    );
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback((productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotalUsd = Math.round(cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0) * 100) / 100;

  return (
    <StoreContext.Provider
      value={{
        currency,
        setCurrency,
        rates,
        ratesProvider,
        ratesUpdatedAt,
        formatPrice,
        cart,
        cartCount,
        cartSubtotalUsd,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        wishlistIds,
        toggleWishlist,
        isWishlisted,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
