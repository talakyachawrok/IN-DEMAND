'use client';

import { apiFetch } from '@/lib/api';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Cpu,
  Home,
  Watch,
  Sparkles,
  Dumbbell,
  Car,
  Plane,
  Zap,
  Flame,
  PackagePlus,
  ShieldCheck,
  Globe,
  Truck,
  HeadphonesIcon,
  CheckCircle2,
} from 'lucide-react';
import { BRAND } from '@/lib/constants';
import { Category, Product } from '@/types';
import { ProductCard } from '@/components/store/ProductCard';
import { EmptyCatalogState } from '@/components/store/EmptyCatalogState';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Cpu, Home, Watch, Sparkles, Dumbbell, Car, Plane, Zap, Flame, PackagePlus,
};

export function HomepageClient({
  categories,
  trending,
  bestSellers,
  newArrivals,
  dbConnected,
}: {
  categories: Category[];
  trending: Product[];
  bestSellers: Product[];
  newArrivals: Product[];
  dbConnected: boolean;
}) {
  const [email, setEmail] = useState('');
  const [subState, setSubState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [subMsg, setSubMsg] = useState('');

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubState('loading');
    try {
      const res = await apiFetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, source: 'homepage' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Subscription failed');
      setSubState('success');
      setSubMsg(data.message || 'Subscribed!');
      setEmail('');
    } catch (err) {
      setSubState('error');
      setSubMsg(err instanceof Error ? err.message : 'Unable to subscribe');
    }
  };

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-gray-100 bg-white">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-brand-blue/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-32 h-[420px] w-[420px] rounded-full bg-brand-orange/5 blur-3xl" />

        <div className="container-app relative py-20 lg:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-7 space-y-6"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-orange/20 bg-brand-orange-light px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-orange">
                <Flame className="h-3.5 w-3.5" /> Global Trending Store · {BRAND.tagline}
              </span>

              <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-brand-ink sm:text-5xl lg:text-6xl">
                {BRAND.heroHeading.replace('In Demand.', '')}
                <span className="bg-gradient-to-r from-brand-blue to-brand-orange bg-clip-text text-transparent">
                  In Demand.
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-gray-600 sm:text-lg">
                {BRAND.heroSubtitle}
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link href="/shop" className="btn-primary px-7 py-3.5 text-base">
                  Shop Now <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/trending" className="btn-outline px-7 py-3.5 text-base">
                  Explore Trending
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 text-xs font-medium text-gray-500">
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-brand-blue" /> Ships to UAE, SA, US, UK & CA</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-brand-blue" /> Verified Order Tracking</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-brand-blue" /> Multi-Currency Pricing</span>
              </div>
            </motion.div>

            {/* Right visual showcase card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="lg:col-span-5"
            >
              <div className="rounded-3xl border border-gray-100 bg-brand-ink p-8 text-white shadow-2xl">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-gray-400">
                  <span>International Markets</span>
                  <span className="rounded-full bg-brand-blue/20 px-2.5 py-0.5 text-brand-blue">Live Platform</span>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  {[
                    { code: 'UAE', label: 'AED Pricing' },
                    { code: 'KSA', label: 'SAR Pricing' },
                    { code: 'US', label: 'USD Pricing' },
                    { code: 'UK', label: 'GBP Pricing' },
                    { code: 'CA', label: 'CAD Pricing' },
                    { code: 'IN', label: 'INR Pricing' },
                  ].map((m) => (
                    <div
                      key={m.code}
                      className="rounded-2xl border border-white/10 bg-white/5 p-4 transition hover:border-brand-blue/60"
                    >
                      <div className="font-display text-lg font-extrabold text-white">{m.code}</div>
                      <div className="text-xs text-gray-400">{m.label}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 flex items-center justify-between rounded-2xl bg-gradient-to-r from-brand-blue to-brand-blue-dark p-4">
                  <div>
                    <p className="text-xs font-medium text-blue-100">CJdropshipping Connected</p>
                    <p className="font-display text-sm font-bold text-white">Real-time sourcing & tracking</p>
                  </div>
                  <Link href="/track-order" className="rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/30">
                    Track
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Shop By Category */}
      <section className="container-app py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-blue">Explore</p>
            <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">Shop By Category</h2>
          </div>
          <Link href="/shop" className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-brand-blue hover:underline">
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.slice(0, 10).map((cat) => {
            const Icon = (cat.icon && ICON_MAP[cat.icon]) || Sparkles;
            return (
              <Link
                key={cat.slug}
                href={`/category/${cat.slug}`}
                className="group flex flex-col items-start rounded-2xl border border-gray-100 bg-brand-surface p-5 transition-all hover:border-brand-blue/30 hover:bg-white hover:shadow-lg"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-blue shadow-sm transition group-hover:bg-brand-blue group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-sm font-bold text-brand-ink group-hover:text-brand-blue">
                  {cat.name}
                </h3>
                <p className="mt-1 text-xs text-gray-500 line-clamp-2">{cat.description}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Trending Products */}
      <section className="bg-brand-surface py-16">
        <div className="container-app">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-brand-orange">
                <Flame className="h-3.5 w-3.5" /> Hot Right Now
              </p>
              <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">Trending Products</h2>
            </div>
            <Link href="/trending" className="text-sm font-semibold text-brand-blue hover:underline">
              Explore All →
            </Link>
          </div>
          {trending.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {trending.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          ) : (
            <EmptyCatalogState dbConnected={dbConnected} />
          )}
        </div>
      </section>

      {/* Best Sellers */}
      {bestSellers.length > 0 && (
        <section className="container-app py-16">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-blue">Customer Favorites</p>
              <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">Best Sellers</h2>
            </div>
            <Link href="/best-sellers" className="text-sm font-semibold text-brand-blue hover:underline">
              View All →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {bestSellers.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* Featured Collections */}
      <section className="container-app py-16">
        <div className="grid gap-6 md:grid-cols-2">
          <Link
            href="/category/electronics-gadgets"
            className="group relative overflow-hidden rounded-3xl bg-brand-ink p-10 text-white transition hover:shadow-xl"
          >
            <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-brand-blue/30 blur-2xl" />
            <span className="text-xs font-bold uppercase tracking-wider text-brand-blue">Featured Collection</span>
            <h3 className="mt-2 font-display text-3xl font-extrabold">Smart Tech & Everyday Gadgets</h3>
            <p className="mt-2 max-w-sm text-sm text-gray-300">
              High-utility innovations designed to save time and elevate your daily setup.
            </p>
            <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-white group-hover:text-brand-orange transition-colors">
              Shop Gadgets <ArrowRight className="h-4 w-4" />
            </span>
          </Link>

          <Link
            href="/category/home-kitchen"
            className="group relative overflow-hidden rounded-3xl border border-gray-200 bg-gradient-to-br from-brand-orange-light to-white p-10 transition hover:shadow-xl"
          >
            <span className="text-xs font-bold uppercase tracking-wider text-brand-orange">Featured Collection</span>
            <h3 className="mt-2 font-display text-3xl font-extrabold text-brand-ink">Modern Home & Kitchen Upgrades</h3>
            <p className="mt-2 max-w-sm text-sm text-gray-600">
              Clean, clever problem-solvers built for organized, smarter living.
            </p>
            <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-brand-ink group-hover:text-brand-orange transition-colors">
              Shop Home <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </div>
      </section>

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <section className="bg-brand-surface py-16">
          <div className="container-app">
            <div className="flex items-end justify-between mb-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-brand-blue">Just Dropped</p>
                <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">New Arrivals</h2>
              </div>
              <Link href="/new-arrivals" className="text-sm font-semibold text-brand-blue hover:underline">
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {newArrivals.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* Why Shop With Us */}
      <section className="container-app py-16">
        <div className="text-center mb-10">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-blue">The IN DEMAND Standard</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">Why Shop With Us</h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Globe, title: 'International Reach', desc: 'Delivering across UAE, Saudi Arabia, US, UK, Canada & more.' },
            { icon: ShieldCheck, title: 'Secure Verified Checkout', desc: 'Tokenized payment gateways with server-side webhook verification.' },
            { icon: Truck, title: 'Real Shipment Tracking', desc: 'Verified carrier tracking numbers with zero invented updates.' },
            { icon: HeadphonesIcon, title: 'Responsive Support', desc: 'Dedicated ticket-based support for orders, shipping & returns.' },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-gray-100 bg-white p-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-blue-light text-brand-blue">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-bold text-brand-ink">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="container-app pb-20">
        <div className="rounded-3xl bg-brand-ink px-6 py-14 text-center text-white sm:px-12">
          <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
            Get Trending Drops First.
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-gray-400">
            Join our newsletter for new arrivals, seasonal offers, and curated must-haves.
          </p>
          <form onSubmit={handleSubscribe} className="mx-auto mt-6 flex max-w-md flex-col sm:flex-row gap-2.5">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-gray-400 focus:border-brand-blue focus:outline-none"
            />
            <button type="submit" disabled={subState === 'loading'} className="btn-orange shrink-0 px-6 py-3">
              {subState === 'loading' ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
          {subMsg && (
            <p className={`mt-3 text-xs font-medium ${subState === 'success' ? 'text-emerald-400' : 'text-rose-400'}`}>
              {subMsg}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
