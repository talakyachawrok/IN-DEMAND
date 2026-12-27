'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowRight, Globe, ShieldCheck, Truck, HeadphonesIcon } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Category, Product } from '@/types';
import { ProductCard } from '@/components/store/ProductCard';
import { EmptyCatalogState } from '@/components/store/EmptyCatalogState';

const CATEGORY_IMAGES: Record<string, string> = {
  'electronics-gadgets': '/images/editorial-tech.jpg',
  'home-kitchen': '/images/editorial-home.jpg',
  'travel-essentials': '/images/editorial-wellness.jpg',
  'beauty-personal-care': '/images/editorial-wellness.jpg',
  'car-accessories': '/images/editorial-automotive.jpg',
  'smart-lifestyle': '/images/hero-editorial.jpg',
};

const EDITORIAL_STORIES = [
  {
    eyebrow: 'Collection 01 · Everyday Tech',
    title: 'Quiet precision for the modern desk.',
    description:
      'Streamlined audio, charging, and workspace objects chosen for clean lines, tactile finishes, and dependable everyday utility — stripped of visual clutter.',
    cta: 'Shop Electronics & Gadgets',
    href: '/category/electronics-gadgets',
    image: '/images/editorial-tech.jpg',
    reverse: false,
  },
  {
    eyebrow: 'Collection 02 · Home & Kitchen',
    title: 'Objects that elevate daily rituals.',
    description:
      'From morning pours to calm counter organization, explore practical modern essentials curated to bring effortless order and understated warmth into your space.',
    cta: 'Shop Home & Kitchen',
    href: '/category/home-kitchen',
    image: '/images/editorial-home.jpg',
    reverse: true,
  },
  {
    eyebrow: 'Collection 03 · Beauty & Wellness',
    title: 'Calm rituals shaped by minimalism.',
    description:
      'Refined personal care tools, tactile textiles, and restorative everyday objects chosen to bring quiet luxury and clarity to your daily routine.',
    cta: 'Shop Beauty & Personal Care',
    href: '/category/beauty-personal-care',
    image: '/images/editorial-wellness.jpg',
    reverse: false,
  },
];

export function HomepageClient({
  categories,
  trending,
  bestSellers,
  newArrivals,
  dbConnected,
  dbError,
}: {
  categories: Category[];
  trending: Product[];
  bestSellers: Product[];
  newArrivals: Product[];
  dbConnected: boolean;
  dbError?: string;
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
        body: JSON.stringify({ email, source: 'homepage' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Subscription failed');
      setSubState('success');
      setSubMsg(data.message || 'Subscribed to IN DEMAND dispatches.');
      setEmail('');
    } catch (err) {
      setSubState('error');
      setSubMsg(err instanceof Error ? err.message : 'Unable to subscribe');
    }
  };

  const featuredCategories = categories.filter((c) => CATEGORY_IMAGES[c.slug]).slice(0, 4);

  return (
    <div className="bg-white">
      {/* 1. Full-Width Editorial Hero Banner */}
      <section className="relative w-full min-h-[78vh] lg:min-h-[84vh] flex items-end overflow-hidden bg-brand-stone">
        <Image
          src="/images/hero-editorial.jpg"
          alt="Curated minimalist lifestyle objects in sunlit architectural interior"
          fill
          priority
          quality={90}
          sizes="100vw"
          className="object-cover object-[72%_center] md:object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/20 to-transparent md:bg-gradient-to-t md:from-black/55 md:via-black/15 md:to-transparent" />

        <div className="container-app relative z-10 pb-14 pt-32 sm:pb-20 lg:pb-24">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="max-w-2xl text-white"
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/80">
              International Edition · Trending Products. Smarter Living.
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.06] tracking-tight sm:text-6xl lg:text-[68px]">
              Objects made for{' '}
              <span className="font-serif italic font-normal">modern</span> living.
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/85 sm:text-base">
              A curated edit of innovative tech, serene home essentials, and refined everyday
              upgrades — delivered across UAE, Saudi Arabia, US, UK & Canada.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2.5 rounded-full bg-white px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink transition hover:bg-brand-surface"
              >
                Shop Now <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/trending"
                className="inline-flex items-center gap-2 rounded-full border border-white/50 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-sm transition hover:bg-white/15"
              >
                Explore Trending
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Shop By Category — Visual Editorial Cards */}
      <section className="container-app py-20 lg:py-28">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="eyebrow">Curated Departments</p>
            <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">
              Shop by <span className="font-serif italic font-normal">category</span>
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink underline underline-offset-8 hover:text-brand-muted transition"
          >
            View All Departments <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {(featuredCategories.length >= 4 ? featuredCategories : categories.slice(0, 4)).map((cat) => (
            <Link
              key={cat.slug}
              href={`/category/${cat.slug}`}
              className="group block"
            >
              <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-brand-surface">
                <Image
                  src={CATEGORY_IMAGES[cat.slug] || '/images/hero-editorial.jpg'}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-white">
                  <span className="font-display text-lg font-medium">{cat.name}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Clean text pills for remaining categories */}
        <div className="mt-8 flex flex-wrap gap-2.5">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/category/${cat.slug}`}
              className="rounded-full border border-brand-border bg-white px-4 py-2 text-xs font-medium text-brand-muted transition hover:border-brand-ink hover:text-brand-ink"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Trending Products (Live Supabase Data Only) */}
      <section className="bg-brand-surface py-20 lg:py-28 border-y border-brand-border/60">
        <div className="container-app">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="eyebrow">Currently In Demand</p>
              <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">
                Trending <span className="font-serif italic font-normal">now</span>
              </h2>
            </div>
            <Link
              href="/trending"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink underline underline-offset-8 hover:text-brand-muted transition"
            >
              Shop Trending <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {trending.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
              {trending.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <EmptyCatalogState dbConnected={dbConnected} dbError={dbError} />
          )}
        </div>
      </section>

      {/* 4. Alternating Editorial Image-and-Text Sections */}
      <section className="container-app py-20 lg:py-28 space-y-24 lg:space-y-32">
        {EDITORIAL_STORIES.map((story) => (
          <motion.div
            key={story.title}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16"
          >
            <div className={`lg:col-span-7 ${story.reverse ? 'lg:order-2' : ''}`}>
              <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-brand-surface">
                <Image
                  src={story.image}
                  alt={story.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
              </div>
            </div>

            <div className={`lg:col-span-5 space-y-5 ${story.reverse ? 'lg:order-1' : ''}`}>
              <p className="eyebrow">{story.eyebrow}</p>
              <h2 className="font-display text-3xl font-semibold leading-[1.15] text-brand-ink sm:text-4xl">
                {story.title}
              </h2>
              <p className="text-sm leading-relaxed text-brand-muted sm:text-base">
                {story.description}
              </p>
              <div className="pt-2">
                <Link href={story.href} className="btn-outline">
                  {story.cta} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        ))}
      </section>

      {/* 5. Best Sellers (when live products exist) */}
      {bestSellers.length > 0 && (
        <section className="container-app pb-20 lg:pb-28">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="eyebrow">Most Collected</p>
              <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">
                Best <span className="font-serif italic font-normal">sellers</span>
              </h2>
            </div>
            <Link
              href="/best-sellers"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink underline underline-offset-8 hover:text-brand-muted"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {bestSellers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* 6. Full-Width Promotional Editorial Banner */}
      <section className="relative overflow-hidden bg-brand-stone border-y border-brand-border">
        <div className="container-app relative z-10 grid items-center gap-10 py-20 lg:py-28 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <p className="eyebrow">International Storefront</p>
            <h2 className="font-display text-3xl font-semibold leading-[1.12] sm:text-5xl text-brand-ink">
              Designed to travel.{' '}
              <span className="font-serif italic font-normal">Priced</span> transparently.
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-brand-muted sm:text-base">
              Browse seamlessly in USD, AED, SAR, GBP, INR, or CAD. Clear settlement pricing,
              encrypted checkout, and verified carrier tracking on every international order.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link href="/new-arrivals" className="btn-primary">
                Shop New Arrivals <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link href="/track-order" className="btn-outline">
                Track An Order
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] overflow-hidden rounded-3xl">
              <Image
                src="/images/promo-banner.jpg"
                alt="Curated minimalist everyday essentials"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 7. New Arrivals (when live products exist) */}
      {newArrivals.length > 0 && (
        <section className="container-app py-20 lg:py-28">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="eyebrow">Latest Additions</p>
              <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">
                New <span className="font-serif italic font-normal">arrivals</span>
              </h2>
            </div>
            <Link
              href="/new-arrivals"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink underline underline-offset-8 hover:text-brand-muted"
            >
              Explore All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {newArrivals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* 8. Customer Benefits Strip */}
      <section className="container-app py-20">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 border-t border-brand-border pt-14">
          {[
            { icon: Globe, title: 'Global Delivery', desc: 'Shipping to UAE, Saudi Arabia, US, UK, Canada, and supported markets.' },
            { icon: ShieldCheck, title: 'Verified Checkout', desc: 'Tokenized gateways with server-side signed webhook confirmation.' },
            { icon: Truck, title: 'Authentic Tracking', desc: 'Real carrier tracking numbers only — never fabricated events.' },
            { icon: HeadphonesIcon, title: 'Dedicated Care', desc: 'Responsive ticket support for every order, question, or return.' },
          ].map((item) => (
            <div key={item.title} className="space-y-3">
              <item.icon className="h-5 w-5 stroke-[1.4] text-brand-ink" />
              <h3 className="font-display text-sm font-semibold uppercase tracking-[0.08em] text-brand-ink">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-brand-muted">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 9. Minimalist Newsletter Section */}
      <section className="container-app pb-24">
        <div className="rounded-3xl bg-brand-ink px-6 py-16 text-center text-white sm:px-14">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/60">
            The Dispatch
          </p>
          <h2 className="mt-3 font-serif italic text-3xl sm:text-5xl font-normal">
            First access to new releases.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-white/70">
            Occasional notes on newly curated essentials, restocks, and seasonal edits.
          </p>
          <form
            onSubmit={handleSubscribe}
            className="mx-auto mt-8 flex max-w-md flex-col sm:flex-row gap-3"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="flex-1 rounded-full border border-white/25 bg-white/10 px-5 py-3 text-sm text-white placeholder:text-white/50 focus:border-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={subState === 'loading'}
              className="rounded-full bg-white px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink transition hover:bg-brand-surface disabled:opacity-50"
            >
              {subState === 'loading' ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
          {subMsg && (
            <p className={`mt-4 text-xs ${subState === 'success' ? 'text-emerald-300' : 'text-rose-300'}`}>
              {subMsg}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
