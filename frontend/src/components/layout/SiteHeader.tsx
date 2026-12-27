'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
import { useStore } from '@/components/providers/StoreProvider';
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
    { label: 'Shop', href: '/shop' },
    { label: 'Trending', href: '/trending' },
    { label: 'Best Sellers', href: '/best-sellers' },
    { label: 'New Arrivals', href: '/new-arrivals' },
  ];

  return (
    <>
      {/* Refined Top Utility Bar */}
      <div className="bg-brand-ink text-white/90">
        <div className="container-app flex h-9 items-center justify-between text-[11px] tracking-[0.06em]">
          <span className="hidden md:inline text-white/60 uppercase">
            Worldwide Shipping · UAE · KSA · US · UK · CA
          </span>
          <Link
            href="/trending"
            className="mx-auto md:mx-0 hover:text-white transition-colors uppercase font-medium"
          >
            {BRAND.announcement}
          </Link>
          <div className="hidden md:flex items-center gap-1.5">
            <Globe className="h-3 w-3 text-white/50" />
            <select
              aria-label="Select Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as typeof currency)}
              className="bg-transparent text-[11px] font-medium uppercase tracking-wider text-white focus:outline-none cursor-pointer"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code} className="text-black">
                  {c.code}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Minimalist Sticky Editorial Header */}
      <header className="sticky top-0 z-40 border-b border-brand-border/80 bg-white/95 backdrop-blur-md">
        <div className="container-app flex h-[72px] items-center justify-between gap-6">
          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="lg:hidden -ml-2 p-2 text-brand-ink hover:text-brand-muted transition-colors"
          >
            {mobileOpen ? <X className="h-5 w-5 stroke-[1.5]" /> : <Menu className="h-5 w-5 stroke-[1.5]" />}
          </button>

          {/* Brand Wordmark */}
          <Link href="/" className="shrink-0 group">
            <span className="font-display text-xl sm:text-[22px] font-bold tracking-[0.18em] text-brand-ink uppercase">
              IN DEMAND
            </span>
          </Link>

          {/* Center Navigation */}
          <nav className="hidden lg:flex items-center gap-9">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-xs font-medium uppercase tracking-[0.12em] text-brand-ink/80 hover:text-brand-ink transition-colors whitespace-nowrap"
              >
                {link.label}
              </Link>
            ))}

            <div
              className="relative"
              onMouseEnter={() => setCatOpen(true)}
              onMouseLeave={() => setCatOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCatOpen((v) => !v)}
                className="flex items-center gap-1 text-xs font-medium uppercase tracking-[0.12em] text-brand-ink/80 hover:text-brand-ink transition-colors"
              >
                Collections <ChevronDown className="h-3.5 w-3.5 stroke-[1.5]" />
              </button>
              {catOpen && (
                <div className="absolute left-1/2 top-full pt-4 -translate-x-1/2 w-[520px] z-50">
                  <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-editorial-hover grid grid-cols-2 gap-x-6 gap-y-2">
                    <div className="col-span-2 mb-2 pb-2 border-b border-brand-border/70">
                      <span className="eyebrow">Explore By Category</span>
                    </div>
                    {DEFAULT_CATEGORIES.map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/category/${cat.slug}`}
                        onClick={() => setCatOpen(false)}
                        className="rounded-lg px-2 py-2 text-sm text-brand-ink/80 hover:bg-brand-surface hover:text-brand-ink transition-colors"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/about"
              className="text-xs font-medium uppercase tracking-[0.12em] text-brand-ink/80 hover:text-brand-ink transition-colors"
            >
              Journal
            </Link>
          </nav>

          {/* Right Icon Utility Bar */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search products"
              className="rounded-full p-2.5 text-brand-ink/80 hover:bg-brand-surface hover:text-brand-ink transition-colors"
            >
              <Search className="h-[18px] w-[18px] stroke-[1.5]" />
            </button>

            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative hidden sm:inline-flex rounded-full p-2.5 text-brand-ink/80 hover:bg-brand-surface hover:text-brand-ink transition-colors"
            >
              <Heart className="h-[18px] w-[18px] stroke-[1.5]" />
              {wishlistIds.length > 0 && (
                <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-ink text-[9px] font-bold text-white">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <Link
              href="/account"
              aria-label="Account"
              className="rounded-full p-2.5 text-brand-ink/80 hover:bg-brand-surface hover:text-brand-ink transition-colors"
            >
              <User className="h-[18px] w-[18px] stroke-[1.5]" />
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Shopping bag"
              className="relative flex items-center gap-2 rounded-full p-2.5 text-brand-ink hover:bg-brand-surface transition-colors"
            >
              <ShoppingBag className="h-[18px] w-[18px] stroke-[1.5]" />
              <span className="text-[11px] font-semibold tracking-wider">{cartCount}</span>
            </button>
          </div>
        </div>

        {/* Clean Expandable Search Overlay */}
        {searchOpen && (
          <div className="border-t border-brand-border/80 bg-brand-surface py-5">
            <form onSubmit={handleSearch} className="container-app flex items-center gap-3 max-w-2xl">
              <Search className="h-4 w-4 text-brand-muted shrink-0" />
              <input
                type="search"
                autoFocus
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search everyday tech, home upgrades, travel essentials..."
                className="w-full bg-transparent text-sm text-brand-ink placeholder:text-brand-subtle focus:outline-none py-1.5"
              />
              <button type="submit" className="btn-primary py-2 px-5 shrink-0">
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-2 text-brand-muted hover:text-brand-ink"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-brand-border bg-white px-6 pb-8 pt-4 space-y-6">
            <div className="flex items-center justify-between border-b border-brand-border/80 pb-4">
              <span className="eyebrow">Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as typeof currency)}
                className="rounded-full border border-brand-border bg-brand-surface px-3 py-1.5 text-xs font-medium"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1">
              {[...navLinks, { label: 'Track Order', href: '/track-order' }, { label: 'Contact', href: '/contact' }, { label: 'About', href: '/about' }].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 text-sm font-medium uppercase tracking-[0.1em] text-brand-ink border-b border-brand-border/50"
                >
                  {link.label}
                </Link>
              ))}
            </div>
            <div>
              <p className="eyebrow mb-3">Collections</p>
              <div className="grid grid-cols-2 gap-2">
                {DEFAULT_CATEGORIES.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/category/${cat.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="py-1.5 text-xs text-brand-muted hover:text-brand-ink"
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
