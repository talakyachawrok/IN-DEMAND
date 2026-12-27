// Central Backend Entry Point — IN DEMAND
// SERVER-ONLY modules: CJdropshipping API 2.0, Payment Gateways, Fulfillment,
// Supabase Server/Admin Clients, Auth/RBAC, Rate Limiting, Validation, Email, Audit Logs.
// NEVER import this module into 'use client' components.

export * from './config/env';
export * from './security/auth';
export * from './security/rate-limit';
export * from './security/validation';
export * from './services/audit';
export * from './services/catalog';
export * from './services/fulfillment';
export * from './cj/client';
export * from './email/client';
export * from './payments/razorpay';
export * from './payments/paypal';
export { createServerSupabaseClient } from './supabase/server';
export { createAdminSupabaseClient } from './supabase/admin';
