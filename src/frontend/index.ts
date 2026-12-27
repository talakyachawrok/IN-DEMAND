// Central Frontend Entry Point — IN DEMAND
// Contains all client-side React components, layouts, and state providers.
// Do NOT import anything from '@/backend/*' into client components here.

export { StoreProvider, useStore } from './components/providers/StoreProvider';
export { StoreShell } from './components/layout/StoreShell';
export { SiteHeader } from './components/layout/SiteHeader';
export { SiteFooter } from './components/layout/SiteFooter';
export { CartDrawer } from './components/layout/CartDrawer';
export { AdminShell } from './components/admin/AdminShell';
export { ProductCard } from './components/store/ProductCard';
export { EmptyCatalogState } from './components/store/EmptyCatalogState';
export { HomepageClient } from './components/store/HomepageClient';
export { ProductListingClient } from './components/store/ProductListingClient';
export { ProductDetailClient } from './components/store/ProductDetailClient';
