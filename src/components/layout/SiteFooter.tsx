import React from 'react';
import Link from 'next/link';
import { BRAND, DEFAULT_CATEGORIES } from '@/lib/constants';
import { ShieldCheck, Globe, Truck, Lock } from 'lucide-react';

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-gray-100 bg-brand-ink text-white">
      <div className="container-app py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-blue font-display font-black text-sm">
                ID
              </div>
              <span className="font-display text-xl font-extrabold tracking-tight">
                IN <span className="text-brand-blue">DEMAND</span>
              </span>
            </Link>
            <p className="text-sm font-medium text-brand-orange">{BRAND.tagline}</p>
            <p className="max-w-sm text-sm leading-relaxed text-gray-400">
              Curated international lifestyle essentials shipped across the United Arab Emirates,
              Saudi Arabia, United States, United Kingdom, Canada, and global markets.
            </p>
            <div className="flex flex-wrap gap-3 pt-2 text-xs text-gray-400">
              <span className="inline-flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 text-brand-blue" /> Encrypted Checkout</span>
              <span className="inline-flex items-center gap-1.5"><Globe className="h-3.5 w-3.5 text-brand-blue" /> Multi-Currency</span>
              <span className="inline-flex items-center gap-1.5"><Truck className="h-3.5 w-3.5 text-brand-blue" /> Verified Tracking</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-brand-blue" /> Secure Webhooks</span>
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-4">Shop</h3>
            <ul className="space-y-2.5 text-sm text-gray-400">
              <li><Link href="/shop" className="hover:text-white transition-colors">Shop All</Link></li>
              <li><Link href="/trending" className="hover:text-white transition-colors">Trending Now</Link></li>
              <li><Link href="/best-sellers" className="hover:text-white transition-colors">Best Sellers</Link></li>
              <li><Link href="/new-arrivals" className="hover:text-white transition-colors">New Arrivals</Link></li>
              {DEFAULT_CATEGORIES.slice(0, 3).map((cat) => (
                <li key={cat.slug}>
                  <Link href={`/category/${cat.slug}`} className="hover:text-white transition-colors">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-4">Customer Care</h3>
            <ul className="space-y-2.5 text-sm text-gray-400">
              <li><Link href="/track-order" className="hover:text-white transition-colors">Track Your Order</Link></li>
              <li><Link href="/faq" className="hover:text-white transition-colors">FAQs</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">Contact Support</Link></li>
              <li><Link href="/account" className="hover:text-white transition-colors">My Account</Link></li>
              <li><Link href="/wishlist" className="hover:text-white transition-colors">Wishlist</Link></li>
              <li><Link href="/about" className="hover:text-white transition-colors">About Us</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-4">Policies</h3>
            <ul className="space-y-2.5 text-sm text-gray-400">
              <li><Link href="/shipping-policy" className="hover:text-white transition-colors">Shipping Policy</Link></li>
              <li><Link href="/refund-policy" className="hover:text-white transition-colors">Refund & Return Policy</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white transition-colors">Terms & Conditions</Link></li>
              <li><Link href="/admin" className="text-gray-500 hover:text-brand-blue transition-colors">Admin Console</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-gray-400">
          <p>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</p>
          <p>Support: <a href={`mailto:${BRAND.supportEmail}`} className="text-white hover:text-brand-blue">{BRAND.supportEmail}</a></p>
        </div>
      </div>
    </footer>
  );
}
