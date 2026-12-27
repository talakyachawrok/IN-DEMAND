export type CurrencyCode = 'USD' | 'AED' | 'SAR' | 'GBP' | 'INR' | 'CAD';

export type OrderStatus =
  | 'new_order'
  | 'payment_pending'
  | 'payment_confirmed'
  | 'ready_for_fulfillment'
  | 'submitted_to_cj'
  | 'processing'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'refund_requested'
  | 'refunded';

export type PaymentStatus =
  | 'pending'
  | 'processing'
  | 'paid'
  | 'failed'
  | 'partially_refunded'
  | 'refunded';

export type FulfillmentStatus =
  | 'unfulfilled'
  | 'pending_approval'
  | 'submitting'
  | 'submitted'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'failed'
  | 'cancelled';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  icon: string | null;
  parent_id: string | null;
  sort_order: number;
  is_active: boolean;
  cj_category_id?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  title: string;
  sku: string | null;
  cj_vid: string | null;
  option1_name: string | null;
  option1_value: string | null;
  option2_name: string | null;
  option2_value: string | null;
  color: string | null;
  size: string | null;
  image_url: string | null;
  cost_price: number;
  selling_price: number;
  compare_at_price: number | null;
  weight_grams: number | null;
  stock_quantity: number;
  is_active: boolean;
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface ProductFAQ {
  question: string;
  answer: string;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  category_id: string | null;
  sku: string | null;
  cost_price: number;
  shipping_estimate_cost: number;
  ad_allowance: number;
  payment_fee_estimate: number;
  selling_price: number;
  compare_at_price: number | null;
  currency: string;
  status: 'draft' | 'published' | 'archived';
  is_trending: boolean;
  is_best_seller: boolean;
  is_new_arrival: boolean;
  is_featured: boolean;
  tags: string[];
  specifications: ProductSpecification[];
  benefits: string[];
  faqs: ProductFAQ[];
  weight_grams: number | null;
  shipping_min_days: number | null;
  shipping_max_days: number | null;
  supplier_source: 'manual' | 'cjdropshipping';
  sales_count: number;
  rating_avg: number;
  review_count: number;
  seo_title: string | null;
  seo_description: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  category?: Category | null;
  images?: ProductImage[];
  variants?: ProductVariant[];
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string | null;
  author_name: string;
  rating: number;
  title: string | null;
  comment: string;
  verified_purchase: boolean;
  source: 'customer' | 'verified_import';
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface CartItem {
  key: string; // productId::variantId
  productId: string;
  variantId: string | null;
  title: string;
  variantTitle: string | null;
  slug: string;
  imageUrl: string | null;
  unitPrice: number; // base USD
  compareAtPrice?: number | null;
  quantity: number;
  maxStock: number;
  cjVid?: string | null;
}

export interface ShippingAddress {
  recipient_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state_province: string;
  postal_code: string;
  country_code: string;
  country_name: string;
}

export interface OrderRecord {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_email: string;
  customer_name: string;
  customer_phone: string | null;
  shipping_address: ShippingAddress;
  shipping_country_code: string;
  shipping_method: string | null;
  base_currency: string;
  subtotal: number;
  shipping_cost: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  display_currency: string;
  display_exchange_rate: number;
  display_total: number;
  settlement_currency: string;
  settlement_total: number;
  supplier_product_cost: number;
  supplier_shipping_cost: number;
  payment_gateway_fee: number;
  ad_spend_allocation: number;
  estimated_net_profit: number;
  coupon_code: string | null;
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  fulfillment_status: FulfillmentStatus;
  cj_order_id: string | null;
  cj_shipment_order_id: string | null;
  cj_order_status: string | null;
  cj_logistic_name: string | null;
  cj_error_message: string | null;
  fulfillment_attempts: number;
  created_at: string;
  updated_at: string;
  items?: Array<{
    id: string;
    product_id: string | null;
    variant_id: string | null;
    product_title: string;
    variant_title: string | null;
    sku: string | null;
    cj_pid: string | null;
    cj_vid: string | null;
    image_url: string | null;
    quantity: number;
    unit_price: number;
    unit_cost: number;
    total_price: number;
  }>;
  shipments?: Array<{
    id: string;
    carrier: string | null;
    logistic_name: string | null;
    tracking_number: string | null;
    tracking_url: string | null;
    status: string;
    shipped_at: string | null;
    delivered_at: string | null;
    last_synced_at: string | null;
    events?: Array<{
      id: string;
      event_time: string;
      status: string;
      location: string | null;
      description: string;
    }>;
  }>;
}

export interface IntegrationStatus {
  supabase: { configured: boolean; label: string; missingEnv: string[] };
  cj: { configured: boolean; label: string; missingEnv: string[]; mode: string; payType: string };
  razorpay: { configured: boolean; webhookConfigured: boolean; settlementCurrency: string; missingEnv: string[]; note: string };
  paypal: { configured: boolean; webhookConfigured: boolean; mode: string; settlementCurrency: string; missingEnv: string[]; note: string };
  email: { configured: boolean; provider: string; missingEnv: string[] };
  exchangeRates: { configured: boolean; provider: string };
}
