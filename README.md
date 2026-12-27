# IN DEMAND — International Dropshipping Ecommerce Platform

**Tagline:** *"Trending Products. Smarter Living."*

Decoupled **monorepo** with **two separate, independently deployable top-level folders**:

```
IN DEMAND/
├── frontend/          # Standalone Next.js 14 App (Deploy on Vercel)
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── app/       # Public storefront, checkout, tracking, policies, account & admin pages
│       ├── components/# Layouts, providers, storefront & admin UI
│       └── lib/       # api.ts client helper, currency, pricing, constants, browser Supabase auth
│
└── backend/           # Standalone Node.js + Express + TypeScript API (Deploy on Render / Railway / VPS)
    ├── package.json
    ├── .env.example
    ├── supabase/      # PostgreSQL schema (001_initial_schema.sql) & reference seed.sql
    └── src/
        ├── server.ts  # Express server (CORS, raw-body webhooks, security headers, routers)
        ├── routes/    # public, checkout, webhooks, cj, admin
        ├── cj/        # Official CJdropshipping API 2.0 client
        ├── payments/  # Razorpay International & PayPal Orders v2 + signed webhooks + refunds
        ├── email/     # Resend transactional emails
        ├── security/  # Bearer JWT + RBAC admin middleware, Zod validation, rate limiting
        ├── services/  # Safe CJ fulfillment, audit logs, notifications
        └── supabase/  # Service-role admin client
```

---

## 1. Run Locally (Two Terminals)

### Backend API (`http://localhost:5000`)
```bash
cd backend
cp .env.example .env          # Fill in Supabase, CJ, Razorpay/PayPal & Resend keys
npm install
npm run dev
```

### Frontend App (`http://localhost:3000`)
```bash
cd frontend
cp .env.example .env.local    # Set NEXT_PUBLIC_API_URL=http://localhost:5000 & public Supabase keys
npm install
npm run dev
```

---

## 2. Database Setup (Supabase PostgreSQL)

Run these two SQL files inside **Supabase → SQL Editor**:
1. [`backend/supabase/migrations/001_initial_schema.sql`](backend/supabase/migrations/001_initial_schema.sql)
2. [`backend/supabase/seed.sql`](backend/supabase/seed.sql)

Promote your owner account to admin after registering at `/register`:
```sql
INSERT INTO public.admin_users (user_id, email, full_name, role, is_active)
SELECT id, email, COALESCE(raw_user_meta_data->>'full_name', 'Store Owner'), 'super_admin', TRUE
FROM auth.users
WHERE email = 'your-admin@example.com'
ON CONFLICT (user_id) DO UPDATE SET role = 'super_admin', is_active = TRUE;
```

---

## 3. Separate Deployment

- **Backend (`backend/`)** → Deploy to **Render**, **Railway**, **Fly.io**, or VPS:
  - Root Directory: `backend`
  - Build Command: `npm install && npm run build`
  - Start Command: `npm start`
  - Set `FRONTEND_URL` to your live Vercel domain (e.g. `https://indemand.store`) for CORS.
  - Register payment webhooks pointing to `https://YOUR_BACKEND_DOMAIN/api/webhooks/razorpay` and `https://YOUR_BACKEND_DOMAIN/api/webhooks/paypal`.
- **Frontend (`frontend/`)** → Deploy to **Vercel**:
  - Root Directory: `frontend`
  - Set `NEXT_PUBLIC_API_URL` to your live backend API URL (`https://YOUR_BACKEND_DOMAIN`).
  - Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL`.

---

## 4. Security & Compliance Notes

- **Zero secret leakage:** `frontend/` never holds `SUPABASE_SERVICE_ROLE_KEY`, `CJ_API_KEY`, payment secrets, or email API keys.
- **Raw-body signed webhooks:** `/api/webhooks/*` is mounted with `express.raw()` before `express.json()` so HMAC-SHA256 (Razorpay) and PayPal signature verification always verify exact bytes.
- **India-based merchant compliance:** Consult a CA regarding Indian GST, LUT, FEMA, e-FIRC reconciliation, and Razorpay PA-CB / PayPal India dropshipping eligibility.
