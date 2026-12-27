'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  ShoppingBag,
  User,
  Menu,
  X,
  Heart,
  ChevronDown,
  Globe,
} from 'lucide-react';
import { BRAND, DEFAULT_CATEGORIES, SUPPORTED_CURRENCIES } from '@/lib/constants';
import { useStore } from '@/frontend/components/providers/StoreProvider';
import { useRouter } from 'next/navigation';
import { CartDrawer } from './CartDrawer';

export function SiteHeader() {
  const { currency, setCurrency, cartCount, setCartOpen, wishlistIds } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (q) {
      setSearchOpen(false);
      router.push(`/shop?q=${encodeURIComponent(q)}`);
    }
  };

  const navLinks = [
    { label: 'Home', href: '/' },
    { label: 'Shop All', href: '/shop' },
    { label: 'Trending Now', href: '/trending' },
    { label: 'Best Sellers', href: '/best-sellers' },
    { label: 'New Arrivals', href: '/new-arrivals' },
  ];

  return (
    <>
      {/* Announcement Bar */}
      <div className="bg-brand-ink text-white">
        <div className="container-app flex items-center justify-between py-2 text-xs font-medium">
          <span className="hidden sm:inline text-white/70">International Shipping: UAE · SA · US · UK · CA</span>
          <Link href="/trending" className="mx-auto sm:mx-0 flex items-center gap-2 hover:text-brand-orange transition-colors">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-brand-orange animate-pulse-subtle" />
            <span>{BRAND.announcement}</span>
          </Link>
          <div className="hidden sm:flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5 text-white/60" />
            <select
              aria-label="Select Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as typeof currency)}
              className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code} className="text-black">
                  {c.flag} {c.code}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur-md">
        <div className="container-app flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0 group">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-ink text-white font-display font-black text-sm group-hover:bg-brand-blue transition-colors">
              ID
            </div>
            <span className="font-display text-xl font-extrabold tracking-tight text-brand-ink">
              IN <span className="text-brand-blue">DEMAND</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-gray-700 hover:text-brand-blue transition-colors whitespace-nowrap"
              >
                {link.label}
              </Link>
            ))}

            {/* Categories Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setCatOpen(true)}
              onMouseLeave={() => setCatOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCatOpen((v) => !v)}
                className="flex items-center gap-1 text-sm font-medium text-gray-700 hover:text-brand-blue transition-colors"
              >
                Categories <ChevronDown className="h-4 w-4" />
              </button>
              {catOpen && (
                <div className="absolute left-1/2 top-full pt-3 -translate-x-1/2 w-[480px] z-50">
                  <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-xl grid grid-cols-2 gap-1">
                    {DEFAULT_CATEGORIES.map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/category/${cat.slug}`}
                        onClick={() => setCatOpen(false)}
                        className="rounded-xl px-3 py-2 text-sm font-medium text-gray-700 hover:bg-brand-blue-light hover:text-brand-blue transition-colors"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/contact"
              className="text-sm font-medium text-gray-700 hover:text-brand-blue transition-colors"
            >
              Contact
            </Link>
          </nav>

          {/* Action Icons */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search products"
              className="rounded-xl p-2 text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <Search className="h-5 w-5" />
            </button>

            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative hidden sm:inline-flex rounded-xl p-2 text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <Heart className="h-5 w-5" />
              {wishlistIds.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-orange text-[10px] font-bold text-white">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <Link
              href="/account"
              aria-label="Account"
              className="rounded-xl p-2 text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <User className="h-5 w-5" />
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Shopping cart"
              className="relative flex items-center gap-1.5 rounded-xl bg-brand-ink px-3 py-2 text-sm font-semibold text-white hover:bg-brand-blue transition-colors"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-orange px-1 text-[11px] font-bold text-white">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              className="lg:hidden rounded-xl p-2 text-gray-700 hover:bg-gray-100"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-gray-100 bg-white py-3">
            <form onSubmit={handleSearch} className="container-app flex gap-2">
              <input
                type="search"
                autoFocus
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search trending products, gadgets, home essentials..."
                className="input-field"
              />
              <button type="submit" className="btn-primary shrink-0">
                Search
              </button>
            </form>
          </div>
        )}

        {/* Mobile Drawer Menu */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-gray-100 bg-white px-4 pb-6 pt-3 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as typeof currency)}
                className="rounded-lg border border-gray-200 px-2.5 py-1 text-sm font-medium"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/track-order"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50"
              >
                Track Order
              </Link>
              <Link
                href="/contact"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50"
              >
                Contact
              </Link>
            </div>
            <div>
              <p className="px-3 mb-1 text-xs font-semibold uppercase tracking-wider text-gray-400">Categories</p>
              <div className="grid grid-cols-2 gap-1">
                {DEFAULT_CATEGORIES.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/category/${cat.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-brand-blue-light hover:text-brand-blue"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      <CartDrawer />
    </>
  );
}
