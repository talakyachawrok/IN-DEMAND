-- ============================================================================
-- IN DEMAND — Initial Reference Seed Data
-- Run AFTER 001_initial_schema.sql in Supabase SQL Editor.
-- Note: Contains NO fake orders, NO fake reviews, NO fake tracking events.
-- ============================================================================

-- 10 Core Categories
INSERT INTO public.categories (name, slug, description, icon, sort_order, is_active, seo_title, seo_description)
VALUES
  ('Electronics & Gadgets', 'electronics-gadgets', 'Innovative everyday tech, chargers, audio, and smart accessories.', 'Cpu', 1, TRUE, 'Electronics & Gadgets | IN DEMAND', 'Shop trending electronics and smart gadgets shipped internationally.'),
  ('Home & Kitchen', 'home-kitchen', 'Smart organizers, modern kitchen tools, and practical home upgrades.', 'Home', 2, TRUE, 'Home & Kitchen | IN DEMAND', 'Upgrade your space with practical, modern home and kitchen essentials.'),
  ('Fashion & Accessories', 'fashion-accessories', 'Minimalist everyday carry, sunglasses, watches, and style staples.', 'Watch', 3, TRUE, 'Fashion & Accessories | IN DEMAND', 'Explore trending fashion accessories built for modern living.'),
  ('Beauty & Personal Care', 'beauty-personal-care', 'Grooming tools, skincare devices, and self-care essentials.', 'Sparkles', 4, TRUE, 'Beauty & Personal Care | IN DEMAND', 'Discover beauty tools and personal care must-haves.'),
  ('Fitness & Wellness', 'fitness-wellness', 'Recovery gear, home workout accessories, and wellness tech.', 'Dumbbell', 5, TRUE, 'Fitness & Wellness | IN DEMAND', 'Gear up for smarter training and daily recovery.'),
  ('Car Accessories', 'car-accessories', 'Mounts, organizers, cleaning gear, and smart automotive essentials.', 'Car', 6, TRUE, 'Car Accessories | IN DEMAND', 'Smart accessories designed to upgrade every drive.'),
  ('Travel Essentials', 'travel-essentials', 'Compact organizers, adapters, and carry-on upgrades for global travel.', 'Plane', 7, TRUE, 'Travel Essentials | IN DEMAND', 'Travel lighter and smarter with must-have travel essentials.'),
  ('Smart Lifestyle', 'smart-lifestyle', 'Automated conveniences and design-forward tools for modern routines.', 'Zap', 8, TRUE, 'Smart Lifestyle | IN DEMAND', 'Elevate your daily routine with smart lifestyle innovations.'),
  ('Viral Products', 'viral-products', 'Most talked-about finds curated from global demand trends.', 'Flame', 9, TRUE, 'Viral Products | IN DEMAND', 'Shop the latest viral finds currently in demand worldwide.'),
  ('New Arrivals', 'new-arrivals', 'Freshly sourced products added to the IN DEMAND catalog.', 'PackagePlus', 10, TRUE, 'New Arrivals | IN DEMAND', 'Be the first to shop our newest trending product releases.')
ON CONFLICT (slug) DO NOTHING;

-- Default Store Settings
INSERT INTO public.store_settings (key, value, description)
VALUES
  ('store_profile', '{
    "store_name": "IN DEMAND",
    "tagline": "Trending Products. Smarter Living.",
    "support_email": "support@indemand.store",
    "base_currency": "USD",
    "target_countries": ["AE","SA","US","GB","CA","IN"]
  }'::jsonb, 'Core store identity and market configuration'),
  ('fulfillment', '{
    "mode": "manual",
    "cj_pay_type": "3",
    "auto_retry_limit": 3,
    "require_paid_order": true
  }'::jsonb, 'CJdropshipping fulfillment mode and safeguards'),
  ('shipping', '{
    "free_shipping_threshold_usd": 75,
    "default_flat_rate_usd": 6.95,
    "estimated_min_days": 7,
    "estimated_max_days": 15,
    "notes": "Actual delivery estimates depend on destination country and selected carrier method."
  }'::jsonb, 'Storefront shipping defaults when live CJ freight quote is unavailable'),
  ('tax_compliance', '{
    "tax_enabled": false,
    "tax_mode": "exclusive",
    "default_tax_rate_percent": 0,
    "country_rules": {},
    "legal_entity_name": "",
    "gst_number": "",
    "lut_number": "",
    "iec_code": "",
    "invoice_prefix": "IND",
    "compliance_note": "Configure tax rules only after consulting a qualified CA/tax advisor regarding Indian GST, LUT, FEMA, and destination-country rules."
  }'::jsonb, 'Configurable tax, GST, LUT, and export invoice metadata'),
  ('pricing_defaults', '{
    "default_payment_fee_percent": 3.5,
    "default_payment_fee_fixed": 0.30,
    "default_ad_allowance_percent": 20,
    "default_profit_margin_percent": 30
  }'::jsonb, 'Default values for the CJ product importer pricing calculator'),
  ('announcements', '{
    "enabled": true,
    "text": "Discover What''s Trending – Shop the Latest Must-Haves!",
    "href": "/trending"
  }'::jsonb, 'Top storefront announcement bar')
ON CONFLICT (key) DO NOTHING;

-- Baseline reference exchange rates (will be refreshed live via /api/currency)
INSERT INTO public.exchange_rates (currency, rate_from_usd, provider)
VALUES
  ('USD', 1.000000, 'seed_reference'),
  ('AED', 3.672500, 'seed_reference'),
  ('SAR', 3.750000, 'seed_reference'),
  ('GBP', 0.790000, 'seed_reference'),
  ('INR', 84.500000, 'seed_reference'),
  ('CAD', 1.400000, 'seed_reference')
ON CONFLICT (currency) DO NOTHING;

-- ============================================================================
-- TO GRANT YOURSELF ADMIN ACCESS AFTER REGISTERING AT /register:
-- Replace 'your-admin@example.com' with your registered account email:
--
-- INSERT INTO public.admin_users (user_id, email, full_name, role, is_active)
-- SELECT id, email, COALESCE(raw_user_meta_data->>'full_name', 'Store Owner'), 'super_admin', TRUE
-- FROM auth.users
-- WHERE email = 'your-admin@example.com'
-- ON CONFLICT (user_id) DO UPDATE SET role = 'super_admin', is_active = TRUE;
-- ============================================================================
