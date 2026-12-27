# IN DEMAND — Backend Architecture

All **server-side services, third-party API integrations, security utilities, database clients, and webhook logic** live inside [`src/backend/`](src/backend/), exposed through Next.js API routes in `src/app/api/`.

> **Entry file:** [`src/backend/index.ts`](src/backend/index.ts) — **SERVER-ONLY** (never import in client components).

---

## Folder Structure

```
src/backend/
├── index.ts                              # Central backend barrel export (server-only)
├── config/
│   └── env.ts                            # Integration status & env readiness checks
├── security/
│   ├── auth.ts                           # Session & RBAC admin authorization helpers
│   ├── rate-limit.ts                     # Sliding-window request rate limiter
│   └── validation.ts                     # Zod schemas for all API inputs
├── supabase/
│   ├── server.ts                         # SSR cookie-aware Supabase client
│   ├── admin.ts                          # Service-role client (webhooks, tokens, audits)
│   └── middleware.ts                     # Session refresh & route protection helper
├── cj/
│   └── client.ts                         # Official CJdropshipping API 2.0 client
├── payments/
│   ├── razorpay.ts                       # Razorpay International orders, HMAC webhook verify & refunds
│   └── paypal.ts                         # PayPal Orders v2 capture, webhook verify & refunds
├── email/
│   └── client.ts                         # Resend transactional email service & HTML templates
└── services/
    ├── catalog.ts                        # Server-side catalog & review queries
    ├── fulfillment.ts                    # Safe CJ order submission (paid-only, idempotent)
    └── audit.ts                          # Audit log & admin notification writers
```

## Database (`supabase/`)

- [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) — 28+ PostgreSQL tables, foreign keys, indexes, triggers, storage bucket, and strict Row Level Security (RLS).
- [`supabase/seed.sql`](supabase/seed.sql) — 10 core categories, default store settings, and baseline exchange rates.

## API Routes (`src/app/api/`)

| Group | Endpoints |
|---|---|
| **Public** | `GET /api/health`, `GET /api/currency`, `GET /api/products`, `POST /api/track`, `POST /api/newsletter`, `POST /api/contact`, `POST /api/coupons/validate`, `POST /api/shipping/quote` |
| **Customer Auth** | `POST /api/reviews` |
| **Checkout & Webhooks** | `POST /api/checkout/create`, `POST /api/checkout/paypal/capture`, `POST /api/webhooks/razorpay`, `POST /api/webhooks/paypal` |
| **CJdropshipping (Admin)** | `GET /api/cj/test`, `GET /api/cj/categories`, `GET /api/cj/products`, `GET /api/cj/product/[pid]`, `POST /api/cj/freight`, `POST /api/cj/import`, `POST /api/cj/sync` |
| **Admin Console** | `/api/admin/overview`, `/api/admin/products`, `/api/admin/products/[id]`, `/api/admin/categories`, `/api/admin/orders`, `/api/admin/orders/[id]`, `/api/admin/orders/[id]/fulfill`, `/api/admin/refunds`, `/api/admin/coupons`, `/api/admin/settings`, `/api/admin/customers`, `/api/admin/payments` |

## Required Server-Only Environment Variables

See [`.env.example`](.env.example). Never expose `SUPABASE_SERVICE_ROLE_KEY`, `CJ_API_KEY`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `PAYPAL_CLIENT_SECRET`, or `RESEND_API_KEY` to the browser.
