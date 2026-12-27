-- ============================================================================
-- IN DEMAND — Safe, Idempotent Admin RBAC & Profiles Bootstrap Migration
-- Does NOT delete any existing records and does NOT create duplicate tables.
-- Run after 001_initial_schema.sql (or standalone if verifying admin_users).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Ensure customer_profiles exists (canonical profiles table)
CREATE TABLE IF NOT EXISTS public.customer_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  preferred_currency TEXT NOT NULL DEFAULT 'USD' CHECK (preferred_currency IN ('USD','AED','SAR','GBP','INR','CAD')),
  preferred_country TEXT NOT NULL DEFAULT 'US',
  marketing_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Expose `profiles` view without duplicating the table (RLS enforced via security_invoker)
CREATE OR REPLACE VIEW public.profiles WITH (security_invoker = true) AS
SELECT * FROM public.customer_profiles;

-- 2. Ensure admin_users exists with strict role constraints
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'manager' CHECK (role IN ('super_admin','manager','support')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Hardened SECURITY DEFINER helpers (locked search_path avoids schema hijacking)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = auth.uid() AND is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = auth.uid() AND role = 'super_admin' AND is_active = TRUE
  );
$$;

-- 4. Enable RLS
ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- 5. Idempotent RLS Policies
DROP POLICY IF EXISTS "Users read own profile" ON public.customer_profiles;
CREATE POLICY "Users read own profile" ON public.customer_profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Users update own profile" ON public.customer_profiles;
CREATE POLICY "Users update own profile" ON public.customer_profiles
  FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "Admin manage profiles" ON public.customer_profiles;
CREATE POLICY "Admin manage profiles" ON public.customer_profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Regular signed-in users can read ONLY their own admin_users row (returns empty for customers).
-- Regular users CANNOT insert, update, or promote themselves in admin_users!
DROP POLICY IF EXISTS "Admin read admin_users" ON public.admin_users;
CREATE POLICY "Admin read admin_users" ON public.admin_users
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Super admin manage admin_users" ON public.admin_users;
CREATE POLICY "Super admin manage admin_users" ON public.admin_users
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- ============================================================================
-- TO PROMOTE YOUR FIRST SUPER ADMIN (RUN AFTER REGISTERING AT /register):
-- Replace 'your-admin@example.com' with your verified account email.
--
-- INSERT INTO public.admin_users (user_id, email, full_name, role, is_active)
-- SELECT id, email, COALESCE(raw_user_meta_data->>'full_name', 'Store Owner'), 'super_admin', TRUE
-- FROM auth.users
-- WHERE email = 'your-admin@example.com'
-- ON CONFLICT (user_id) DO UPDATE SET role = 'super_admin', is_active = TRUE;
-- ============================================================================
