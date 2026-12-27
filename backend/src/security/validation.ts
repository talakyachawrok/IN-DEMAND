import { z } from 'zod';

export const currencySchema = z.enum(['USD', 'AED', 'SAR', 'GBP', 'INR', 'CAD']);

export const shippingAddressSchema = z.object({
  recipient_name: z.string().min(2, 'Recipient name is required').max(120),
  phone: z.string().min(6, 'Valid phone number is required').max(30),
  address_line1: z.string().min(4, 'Street address is required').max(200),
  address_line2: z.string().max(200).optional().default(''),
  city: z.string().min(2, 'City is required').max(100),
  state_province: z.string().min(1, 'State / Emirate / Province is required').max(100),
  postal_code: z.string().min(2, 'Postal / ZIP code is required').max(24),
  country_code: z.string().length(2, '2-letter ISO country code required').toUpperCase(),
  country_name: z.string().min(2).max(100),
});

export const checkoutCreateSchema = z.object({
  customer_email: z.string().email('Valid email address required'),
  customer_name: z.string().min(2).max(120),
  customer_phone: z.string().min(6).max(30).optional(),
  shipping_address: shippingAddressSchema,
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().nullable().optional(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1, 'Cart cannot be empty')
    .max(50),
  display_currency: currencySchema.default('USD'),
  payment_provider: z.enum(['razorpay', 'paypal']),
  coupon_code: z.string().max(40).optional().nullable(),
  shipping_method: z.string().max(100).optional(),
  customer_notes: z.string().max(500).optional(),
  idempotency_key: z.string().min(8).max(128),
});

export const productCreateSchema = z.object({
  title: z.string().min(2).max(220),
  slug: z.string().min(2).max(140).optional(),
  short_description: z.string().max(400).optional().nullable(),
  description: z.string().max(20000).optional().nullable(),
  category_id: z.string().uuid().optional().nullable(),
  sku: z.string().max(80).optional().nullable(),
  cost_price: z.number().min(0).default(0),
  shipping_estimate_cost: z.number().min(0).default(0),
  ad_allowance: z.number().min(0).default(0),
  payment_fee_estimate: z.number().min(0).default(0),
  selling_price: z.number().positive('Selling price must be greater than 0'),
  compare_at_price: z.number().min(0).optional().nullable(),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  is_trending: z.boolean().default(false),
  is_best_seller: z.boolean().default(false),
  is_new_arrival: z.boolean().default(true),
  is_featured: z.boolean().default(false),
  tags: z.array(z.string().max(50)).default([]),
  specifications: z
    .array(z.object({ label: z.string().min(1), value: z.string().min(1) }))
    .default([]),
  benefits: z.array(z.string().max(240)).default([]),
  faqs: z
    .array(z.object({ question: z.string().min(1), answer: z.string().min(1) }))
    .default([]),
  weight_grams: z.number().int().min(0).optional().nullable(),
  shipping_min_days: z.number().int().min(1).optional().nullable(),
  shipping_max_days: z.number().int().min(1).optional().nullable(),
  seo_title: z.string().max(120).optional().nullable(),
  seo_description: z.string().max(300).optional().nullable(),
  images: z
    .array(
      z.object({
        url: z.string().url(),
        alt_text: z.string().max(200).optional().nullable(),
        is_primary: z.boolean().optional(),
      })
    )
    .default([]),
  variants: z
    .array(
      z.object({
        title: z.string().min(1).max(160),
        sku: z.string().max(100).optional().nullable(),
        cj_vid: z.string().max(100).optional().nullable(),
        option1_name: z.string().max(60).optional().nullable(),
        option1_value: z.string().max(80).optional().nullable(),
        option2_name: z.string().max(60).optional().nullable(),
        option2_value: z.string().max(80).optional().nullable(),
        color: z.string().max(60).optional().nullable(),
        size: z.string().max(60).optional().nullable(),
        image_url: z.string().url().optional().nullable(),
        cost_price: z.number().min(0).default(0),
        selling_price: z.number().positive(),
        compare_at_price: z.number().min(0).optional().nullable(),
        weight_grams: z.number().int().min(0).optional().nullable(),
        stock_quantity: z.number().int().min(0).default(0),
      })
    )
    .default([]),
});

export const cjImportSchema = productCreateSchema.extend({
  cj_pid: z.string().min(1).max(120),
  cj_product_name: z.string().max(300).optional().nullable(),
  cj_category_id: z.string().max(120).optional().nullable(),
  cj_sell_price: z.number().min(0).optional().nullable(),
  raw_metadata: z.record(z.unknown()).optional().nullable(),
  // Enforce safe default: never auto-publish unless admin explicitly opts in
  status: z.enum(['draft', 'published']).default('draft'),
});

export const trackOrderSchema = z.object({
  orderNumber: z.string().min(4).max(40).trim(),
  email: z.string().email().trim().toLowerCase(),
});

export const contactTicketSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  order_number: z.string().max(40).optional().nullable(),
  subject: z.string().min(3).max(160),
  message: z.string().min(10).max(4000),
});

export const newsletterSchema = z.object({
  email: z.string().email(),
  source: z.string().max(60).default('website'),
});

export const reviewSubmitSchema = z.object({
  product_id: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional(),
  comment: z.string().min(8).max(2000),
});

export const couponCreateSchema = z.object({
  code: z.string().min(2).max(40).toUpperCase().regex(/^[A-Z0-9_-]+$/),
  description: z.string().max(240).optional().nullable(),
  discount_type: z.enum(['percentage', 'fixed']),
  discount_value: z.number().positive(),
  min_order_value: z.number().min(0).default(0),
  max_discount_amount: z.number().positive().optional().nullable(),
  usage_limit: z.number().int().positive().optional().nullable(),
  per_customer_limit: z.number().int().positive().optional().nullable(),
  first_order_only: z.boolean().default(false),
  expires_at: z.string().datetime().optional().nullable(),
  is_active: z.boolean().default(true),
});

export const refundSchema = z.object({
  order_id: z.string().uuid(),
  amount: z.number().positive(),
  reason: z.string().min(3).max(500),
});

export const categorySchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional().nullable(),
  image_url: z.string().url().optional().nullable(),
  icon: z.string().max(40).optional().nullable(),
  sort_order: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
  seo_title: z.string().max(120).optional().nullable(),
  seo_description: z.string().max(300).optional().nullable(),
});
