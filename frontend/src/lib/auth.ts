import { createServerSupabaseClient } from '@/lib/supabase/server';

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

export async function getCurrentUser() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user || !user.email) return null;
  return {
    userId: user.id,
    email: user.email,
    fullName: (user.user_metadata?.full_name as string) || undefined,
  };
}

export async function getCurrentAdmin() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user || !user.email) return null;

  const { data } = await supabase
    .from('admin_users')
    .select('role, is_active, full_name')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!data || !data.is_active) return null;
  return {
    userId: user.id,
    email: user.email,
    fullName: data.full_name || (user.user_metadata?.full_name as string) || undefined,
    role: data.role as 'super_admin' | 'manager' | 'support',
  };
}
