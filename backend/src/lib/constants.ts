import { Category, CurrencyCode, OrderStatus, PaymentStatus } from '../types';

export const BRAND = {
  name: 'IN DEMAND',
  tagline: 'Trending Products. Smarter Living.',
  announcement: "Discover What's Trending – Shop the Latest Must-Haves!",
  heroHeading: "Discover What's In Demand.",
  heroSubtitle: 'Explore innovative, trending and must-have products that make everyday life better.',
  supportEmail: process.env.SUPPORT_EMAIL || 'support@indemand.store',
};

export const SUPPORTED_CURRENCIES: Array<{
  code: CurrencyCode;
  symbol: string;
  name: string;
  flag: string;
}> = [
  { code: 'USD', symbol: '$', name: 'US Dollar', flag: '🇺🇸' },
  { code: 'AED', symbol: 'AED ', name: 'UAE Dirham', flag: '🇦🇪' },
  { code: 'SAR', symbol: 'SAR ', name: 'Saudi Riyal', flag: '🇸🇦' },
  { code: 'GBP', symbol: '£', name: 'British Pound', flag: '🇬🇧' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', flag: '🇮🇳' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', flag: '🇨🇦' },
];

export const TARGET_COUNTRIES = [
  { code: 'US', name: 'United States', currency: 'USD' as CurrencyCode, flag: '🇺🇸' },
  { code: 'AE', name: 'United Arab Emirates', currency: 'AED' as CurrencyCode, flag: '🇦🇪' },
  { code: 'SA', name: 'Saudi Arabia', currency: 'SAR' as CurrencyCode, flag: '🇸🇦' },
  { code: 'GB', name: 'United Kingdom', currency: 'GBP' as CurrencyCode, flag: '🇬🇧' },
  { code: 'CA', name: 'Canada', currency: 'CAD' as CurrencyCode, flag: '🇨🇦' },
  { code: 'AU', name: 'Australia', currency: 'USD' as CurrencyCode, flag: '🇦🇺' },
  { code: 'DE', name: 'Germany', currency: 'USD' as CurrencyCode, flag: '🇩🇪' },
  { code: 'FR', name: 'France', currency: 'USD' as CurrencyCode, flag: '🇫🇷' },
  { code: 'IN', name: 'India', currency: 'INR' as CurrencyCode, flag: '🇮🇳' },
  { code: 'SG', name: 'Singapore', currency: 'USD' as CurrencyCode, flag: '🇸🇬' },
  { code: 'KW', name: 'Kuwait', currency: 'USD' as CurrencyCode, flag: '🇰🇼' },
  { code: 'QA', name: 'Qatar', currency: 'USD' as CurrencyCode, flag: '🇶🇦' },
  { code: 'BH', name: 'Bahrain', currency: 'USD' as CurrencyCode, flag: '🇧🇭' },
  { code: 'OM', name: 'Oman', currency: 'USD' as CurrencyCode, flag: '🇴🇲' },
];

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-electronics', name: 'Electronics & Gadgets', slug: 'electronics-gadgets', description: 'Innovative everyday tech, chargers, audio, and smart accessories.', image_url: null, icon: 'Cpu', parent_id: null, sort_order: 1, is_active: true },
  { id: 'cat-home', name: 'Home & Kitchen', slug: 'home-kitchen', description: 'Smart organizers, modern kitchen tools, and practical home upgrades.', image_url: null, icon: 'Home', parent_id: null, sort_order: 2, is_active: true },
  { id: 'cat-fashion', name: 'Fashion & Accessories', slug: 'fashion-accessories', description: 'Minimalist everyday carry, sunglasses, watches, and style staples.', image_url: null, icon: 'Watch', parent_id: null, sort_order: 3, is_active: true },
  { id: 'cat-beauty', name: 'Beauty & Personal Care', slug: 'beauty-personal-care', description: 'Grooming tools, skincare devices, and self-care essentials.', image_url: null, icon: 'Sparkles', parent_id: null, sort_order: 4, is_active: true },
  { id: 'cat-fitness', name: 'Fitness & Wellness', slug: 'fitness-wellness', description: 'Recovery gear, home workout accessories, and wellness tech.', image_url: null, icon: 'Dumbbell', parent_id: null, sort_order: 5, is_active: true },
  { id: 'cat-car', name: 'Car Accessories', slug: 'car-accessories', description: 'Mounts, organizers, cleaning gear, and smart automotive essentials.', image_url: null, icon: 'Car', parent_id: null, sort_order: 6, is_active: true },
  { id: 'cat-travel', name: 'Travel Essentials', slug: 'travel-essentials', description: 'Compact organizers, adapters, and carry-on upgrades for global travel.', image_url: null, icon: 'Plane', parent_id: null, sort_order: 7, is_active: true },
  { id: 'cat-smart', name: 'Smart Lifestyle', slug: 'smart-lifestyle', description: 'Automated conveniences and design-forward tools for modern routines.', image_url: null, icon: 'Zap', parent_id: null, sort_order: 8, is_active: true },
  { id: 'cat-viral', name: 'Viral Products', slug: 'viral-products', description: 'Most talked-about finds curated from global demand trends.', image_url: null, icon: 'Flame', parent_id: null, sort_order: 9, is_active: true },
  { id: 'cat-new', name: 'New Arrivals', slug: 'new-arrivals', description: 'Freshly sourced products added to the IN DEMAND catalog.', image_url: null, icon: 'PackagePlus', parent_id: null, sort_order: 10, is_active: true },
];

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; color: string }> = {
  new_order: { label: 'New Order', color: 'bg-slate-100 text-slate-700' },
  payment_pending: { label: 'Payment Pending', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  payment_confirmed: { label: 'Payment Confirmed', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  ready_for_fulfillment: { label: 'Ready for Fulfillment', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  submitted_to_cj: { label: 'Submitted to CJ', color: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  processing: { label: 'Processing', color: 'bg-sky-50 text-sky-700 border-sky-200' },
  shipped: { label: 'Shipped', color: 'bg-violet-50 text-violet-700 border-violet-200' },
  out_for_delivery: { label: 'Out for Delivery', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  delivered: { label: 'Delivered', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  cancelled: { label: 'Cancelled', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  refund_requested: { label: 'Refund Requested', color: 'bg-amber-50 text-amber-800 border-amber-300' },
  refunded: { label: 'Refunded', color: 'bg-neutral-100 text-neutral-700 border-neutral-200' },
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, { label: string; color: string }> = {
  pending: { label: 'Pending', color: 'bg-amber-50 text-amber-700' },
  processing: { label: 'Processing', color: 'bg-blue-50 text-blue-700' },
  paid: { label: 'Paid', color: 'bg-emerald-50 text-emerald-700' },
  failed: { label: 'Failed', color: 'bg-rose-50 text-rose-700' },
  partially_refunded: { label: 'Partially Refunded', color: 'bg-orange-50 text-orange-700' },
  refunded: { label: 'Refunded', color: 'bg-neutral-100 text-neutral-700' },
};

export const STORE_FAQS = [
  {
    category: 'Orders & Shipping',
    question: 'Which countries do you ship to?',
    answer: 'We ship internationally to the United States, United Arab Emirates, Saudi Arabia, United Kingdom, Canada, and additional supported markets. Available shipping methods and rates are displayed at checkout for your destination country.',
  },
  {
    category: 'Orders & Shipping',
    question: 'How long does delivery take?',
    answer: 'Orders are typically processed within 1–3 business days after payment confirmation. International transit times vary by destination country and selected shipping method, which is shown on the product page and at checkout. We never display guaranteed delivery dates unless provided by the carrier.',
  },
  {
    category: 'Orders & Shipping',
    question: 'How can I track my order?',
    answer: 'Once your order ships and a carrier tracking number is issued, visit our Track Order page and enter your order number together with the email address used at checkout to view verified carrier updates.',
  },
  {
    category: 'Payments & Currency',
    question: 'Can I browse prices in my local currency?',
    answer: 'Yes. Use the currency selector in the navigation bar to view prices in USD, AED, SAR, GBP, INR, or CAD. At checkout, we clearly display both your selected display currency and the exact settlement currency charged by the payment gateway.',
  },
  {
    category: 'Payments & Currency',
    question: 'Are my card details secure?',
    answer: 'We never store raw credit/debit card numbers or CVV codes on our servers. All payments are processed securely through tokenized, PCI-compliant payment providers and confirmed server-side via signed webhooks.',
  },
  {
    category: 'Returns & Refunds',
    question: 'What is your return and refund policy?',
    answer: 'If an item arrives damaged, defective, or significantly different from its description, contact our support team with your order number and photos within the eligible return window. See our Refund & Return Policy page for full terms.',
  },
  {
    category: 'Account & Support',
    question: 'Do I need an account to place an order?',
    answer: 'You can check out as a guest or create an account to save shipping addresses, track orders effortlessly, manage your wishlist, and view your complete order history.',
  },
];
