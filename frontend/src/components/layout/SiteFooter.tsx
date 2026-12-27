import React from 'react';
import Link from 'next/link';
import { BRAND, DEFAULT_CATEGORIES } from '@/lib/constants';
import { ArrowUpRight } from 'lucide-react';

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-brand-border bg-brand-surface text-brand-ink">
      <div className="container-app py-16 lg:py-20">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-5">
            <Link href="/" className="inline-block">
              <span className="font-display text-2xl font-bold tracking-[0.18em] uppercase text-brand-ink">
                {BRAND.name}
              </span>
            </Link>
            <p className="font-serif italic text-xl text-brand-charcoal">{BRAND.tagline}</p>
            <p className="max-w-xs text-sm leading-relaxed text-brand-muted">
              A curated destination for elevated everyday essentials, modern technology, and
              thoughtful design — delivered internationally.
            </p>
            <p className="text-xs text-brand-muted">
              Support:{' '}
              <a
                href={`mailto:${BRAND.supportEmail}`}
                className="text-brand-ink underline underline-offset-4 hover:text-brand-muted"
              >
                {BRAND.supportEmail}
              </a>
            </p>
          </div>

          <div className="lg:col-span-2">
            <h3 className="eyebrow mb-5">Shop</h3>
            <ul className="space-y-3 text-sm text-brand-muted">
              <li><Link href="/shop" className="hover:text-brand-ink transition-colors">Shop All</Link></li>
              <li><Link href="/trending" className="hover:text-brand-ink transition-colors">Trending</Link></li>
              <li><Link href="/best-sellers" className="hover:text-brand-ink transition-colors">Best Sellers</Link></li>
              <li><Link href="/new-arrivals" className="hover:text-brand-ink transition-colors">New Arrivals</Link></li>
              <li><Link href="/wishlist" className="hover:text-brand-ink transition-colors">Wishlist</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="eyebrow mb-5">Collections</h3>
            <ul className="space-y-3 text-sm text-brand-muted">
              {DEFAULT_CATEGORIES.slice(0, 5).map((cat) => (
                <li key={cat.slug}>
                  <Link href={`/category/${cat.slug}`} className="hover:text-brand-ink transition-colors">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="eyebrow mb-5">Client Care</h3>
            <ul className="space-y-3 text-sm text-brand-muted">
              <li><Link href="/track-order" className="hover:text-brand-ink transition-colors">Track Order</Link></li>
              <li><Link href="/faq" className="hover:text-brand-ink transition-colors">FAQs</Link></li>
              <li><Link href="/contact" className="hover:text-brand-ink transition-colors">Contact</Link></li>
              <li><Link href="/account" className="hover:text-brand-ink transition-colors">My Account</Link></li>
              <li><Link href="/about" className="hover:text-brand-ink transition-colors">Our Story</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="eyebrow mb-5">Policies</h3>
            <ul className="space-y-3 text-sm text-brand-muted">
              <li><Link href="/shipping-policy" className="hover:text-brand-ink transition-colors">Shipping Policy</Link></li>
              <li><Link href="/refund-policy" className="hover:text-brand-ink transition-colors">Returns & Refunds</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-brand-ink transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-brand-ink transition-colors">Terms of Service</Link></li>
              <li>
                <Link href="/admin" className="inline-flex items-center gap-1 hover:text-brand-ink transition-colors">
                  Admin Console <ArrowUpRight className="h-3 w-3" />
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-16 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-brand-border pt-8 text-xs text-brand-muted">
          <p>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</p>
          <p className="tracking-[0.06em] uppercase text-[11px]">
            Shipping to UAE · Saudi Arabia · United States · United Kingdom · Canada
          </p>
        </div>
      </div>
    </footer>
  );
}
