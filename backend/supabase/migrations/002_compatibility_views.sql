-- Compatibility views avoiding duplicate tables (security_invoker preserves RLS)
CREATE OR REPLACE VIEW public.profiles WITH (security_invoker = true) AS
SELECT * FROM public.customer_profiles;

CREATE OR REPLACE VIEW public.payment_transactions WITH (security_invoker = true) AS
SELECT * FROM public.payments;

CREATE OR REPLACE VIEW public.shipping_details WITH (security_invoker = true) AS
SELECT * FROM public.shipments;

INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', TRUE)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Admin update product images bucket'
  ) THEN
    CREATE POLICY "Admin update product images bucket" ON storage.objects
      FOR UPDATE USING (bucket_id = 'product-images' AND public.is_admin());
  END IF;
END $$;
