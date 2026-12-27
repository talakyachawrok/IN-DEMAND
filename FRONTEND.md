# IN DEMAND — Frontend Architecture

All **client-side UI, layouts, state providers, and storefront/admin components** live inside [`src/frontend/`](src/frontend/) and render via Next.js App Router pages in `src/app/`.

> **Entry file:** [`src/frontend/index.ts`](src/frontend/index.ts)

---

## Folder Structure

```
src/frontend/
├── index.ts                              # Central frontend barrel export
└── components/
    ├── providers/
    │   └── StoreProvider.tsx             # Cart, wishlist & multi-currency React context
    ├── layout/
    │   ├── StoreShell.tsx                # Public page shell (Header + Main + Footer)
    │   ├── SiteHeader.tsx                # Announcement bar, sticky nav, search, currency selector
    │   ├── SiteFooter.tsx                # Links, trust badges & support info
    │   └── CartDrawer.tsx                # Slide-over shopping cart drawer
    ├── store/
    │   ├── HomepageClient.tsx            # Hero, categories, collections, newsletter
    │   ├── ProductCard.tsx               # Reusable product card (wishlist, quick add, badges)
    │   ├── ProductListingClient.tsx      # Search, filters, sorting & grid
    │   ├── ProductDetailClient.tsx       # Gallery, variants, buy now, specs, FAQs, reviews
    │   └── EmptyCatalogState.tsx         # Honest empty / unconfigured DB state
    └── admin/
        └── AdminShell.tsx                # Admin sidebar navigation & responsive layout
```

## Storefront & Admin Pages (`src/app/`)

- **Public Storefront:** `/`, `/shop`, `/trending`, `/best-sellers`, `/new-arrivals`, `/category/[slug]`, `/product/[slug]`, `/cart`, `/wishlist`, `/checkout`, `/order-success`, `/track-order`
- **Customer Care & Policies:** `/about`, `/contact`, `/faq`, `/shipping-policy`, `/refund-policy`, `/privacy-policy`, `/terms`
- **Customer Account:** `/login`, `/register`, `/account`, `/account/orders`, `/account/profile`
- **Admin Dashboard (RBAC-protected):** `/admin`, `/admin/products`, `/admin/products/add`, `/admin/cj-importer`, `/admin/orders`, `/admin/customers`, `/admin/payments`, `/admin/refunds`, `/admin/shipments`, `/admin/categories`, `/admin/marketing`, `/admin/analytics`, `/admin/settings`, `/admin/integrations`

## Shared Client-Safe Utilities (`src/lib/`)

- `constants.ts` — Brand identity, categories metadata, target countries, status badges, FAQs
- `currency.ts` — Multi-currency conversion & formatting (`USD`, `AED`, `SAR`, `GBP`, `INR`, `CAD`)
- `pricing.ts` — Automatic pricing calculator formula (fixed profit & `%` net margin)
- `utils.ts` — Class merging, slugify, formatting helpers
- `supabase/client.ts` — Browser-safe Supabase client (uses anon key only)

## Security Rule

Never import anything from `@/backend/*` inside `'use client'` components. All privileged calls go through backend API routes under `src/app/api/`.
