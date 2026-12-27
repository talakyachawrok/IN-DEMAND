# IN DEMAND — International Dropshipping Ecommerce Platform

**Tagline:** *"Trending Products. Smarter Living."*

Complete, production-ready international dropshipping platform built with **Next.js 14 (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Lucide Icons**, **Recharts**, **Supabase PostgreSQL/Auth/Storage**, **CJdropshipping Official API 2.0**, and a configurable **Razorpay International / PayPal Cross-Border** payment architecture.

## Project Separation (Frontend & Backend)

The codebase is cleanly separated into dedicated frontend and backend modules while keeping single-click Vercel deployment intact:

- **Frontend:** [`src/frontend/`](src/frontend/) ([`FRONTEND.md`](FRONTEND.md)) — UI components, layouts, providers, storefront & admin clients.
- **Backend:** [`src/backend/`](src/backend/) ([`BACKEND.md`](BACKEND.md)) — server-only services, CJdropshipping API 2.0 client, payment gateways, webhooks, auth/RBAC, validation, email & Supabase server clients.
- **Shared utilities:** `src/lib/` — constants, multi-currency helpers, pricing calculator formula, browser Supabase client.
- **Routing:** `src/app/` — Next.js App Router pages & `/api/*` endpoints.

---

## 1. Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template and fill in your credentials
cp .env.example .env.local

# 3. Start development server
npm run dev

# 4. Typecheck & Production build
npm run typecheck
npm run build
```

---

## 2. Database Setup (Supabase PostgreSQL)

1. Create a new project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run:
   - [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) — creates all 28+ tables, foreign keys, indexes, `updated_at` triggers, review aggregate triggers, storage bucket, and strict **Row Level Security (RLS)** policies.
   - [`supabase/seed.sql`](supabase/seed.sql) — inserts the 10 core categories, default store settings, and baseline exchange rates (contains **no** fake orders, fake reviews, or fake tracking events).
3. Copy `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` (server-only!) into `.env.local`.

### Admin Login Setup (RBAC)
1. Register your owner account via `/register`.
2. In Supabase SQL Editor, run (replacing with your email):
   ```sql
   INSERT INTO public.admin_users (user_id, email, full_name, role, is_active)
   SELECT id, email, COALESCE(raw_user_meta_data->>'full_name', 'Store Owner'), 'super_admin', TRUE
   FROM auth.users
   WHERE email = 'your-admin@example.com'
   ON CONFLICT (user_id) DO UPDATE SET role = 'super_admin', is_active = TRUE;
   ```
3. Sign in at `/login` and open `/admin`.

---

## 3. CJdropshipping Official API 2.0 Integration

Documentation: https://developers.cjdropshipping.com/

Implemented endpoints in [`src/lib/cj/client.ts`](src/lib/cj/client.ts):
- `POST /v1/authentication/getAccessToken` (persisted in `cj_tokens` table)
- `POST /v1/authentication/refreshAccessToken` (auto-refreshed before expiry)
- `GET  /v1/product/getCategory`
- `GET  /v1/product/listV2`
- `GET  /v1/product/query` (with `features=enable_description`, `enable_inventory`, `enable_category`)
- `GET  /v1/product/variant/query`
- `GET  /v1/product/stock/queryByVid`
- `POST /v1/logistic/freightCalculate`
- `POST /v1/shopping/order/createOrderV2` (default `payType: "3"` = safe create-without-auto-pay)
- `POST /v1/shopping/pay/payBalanceV2`
- `GET  /v1/shopping/order/getOrderDetail`
- `GET  /v1/logistic/trackInfo`

**Required credential:** `CJ_API_KEY` (from *My CJ → Authorization → API → API Key*).  
Products imported from `/admin/cj-importer` default to **`draft`** status and are **never auto-published**.  
Orders are **never** submitted to CJ unless `payment_status === 'paid'`.

---

## 4. Payment Gateways (India-Based Merchant Selling Internationally)

| Gateway | Status | Notes for India-based Dropshippers |
|---|---|---|
| **Razorpay International** | Architecture + HMAC-SHA256 Webhook Ready | Requires RBI PA-CB KYC activation & manual dropshipping underwriting review. Settles in INR with **e-FIRC** support. |
| **PayPal India** | Orders v2 + Verified Webhook Ready | Global currencies (USD, GBP, CAD, AED, etc.). Automatic INR repatriation under RBI rules; rolling reserves may apply. |

**Security guarantees:**
- Never collects or stores raw card numbers or CVV.
- Server recomputes all order totals from Supabase DB (never trusts client amounts).
- Explicit `display_currency` vs `settlement_currency` tracking.
- Idempotency keys on orders, payments, and webhook events (`webhook_events` table).
- Refunds executed via real provider APIs at `/api/admin/refunds`.

**Webhook Endpoints to register in provider dashboards:**
- Razorpay: `https://yourdomain.com/api/webhooks/razorpay`
- PayPal: `https://yourdomain.com/api/webhooks/paypal`

---

## 5. Tax & Compliance Note

The store settings panel (`/admin/settings`) provides configurable fields for GSTIN, LUT number (zero-rated exports under Indian GST), IEC code, invoice prefix, and destination-country tax rules. **Consult a qualified CA / tax advisor regarding Indian GST, LUT, FEMA, e-FIRC reconciliation, and foreign VAT/sales tax before enabling live tax collection.**

---

## 6. Deployment (Vercel + Supabase)

1. Push this repository to GitHub/GitLab.
2. Import into [Vercel](https://vercel.com).
3. Add all variables from `.env.example` into Vercel Project Environment Variables.
4. Set `NEXT_PUBLIC_SITE_URL` to your custom domain (`https://yourdomain.com`).
5. Register Razorpay and PayPal production webhooks pointing to your live domain.
6. Verify SSL and run a sandbox end-to-end test order.

---

## 7. Remaining External Credentials & Approvals Checklist

- [ ] Supabase project URL, anon key, service role key
- [ ] CJdropshipping account API key (`CJ_API_KEY`)
- [ ] Razorpay International (PA-CB) KYC + dropshipping approval + webhook secret
- [ ] PayPal India business verification + purpose codes + webhook ID
- [ ] Resend API key & verified sender domain (`EMAIL_FROM`)
- [ ] Custom domain & Vercel production deployment
- [ ] CA/tax advisor review of GST, LUT, FEMA & export invoices
