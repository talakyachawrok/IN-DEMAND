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

export interface AdminCheckResult {
  admin: {
    userId: string;
    email: string;
    fullName?: string;
    role: 'super_admin' | 'manager' | 'support';
  } | null;
  tableMissing: boolean;
  dbError: string | null;
}

export async function checkCurrentAdmin(): Promise<AdminCheckResult> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { admin: null, tableMissing: false, dbError: 'Supabase not configured.' };

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user || !user.email) {
    return { admin: null, tableMissing: false, dbError: null };
  }

  const { data, error } = await supabase
    .from('admin_users')
    .select('role, is_active, full_name')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) {
    return {
      admin: null,
      tableMissing: error.code === 'PGRST205',
      dbError: `${error.code || 'DB_ERROR'}: ${error.message}`,
    };
  }

  if (!data || !data.is_active) {
    return { admin: null, tableMissing: false, dbError: null };
  }

  return {
    admin: {
      userId: user.id,
      email: user.email,
      fullName: data.full_name || (user.user_metadata?.full_name as string) || undefined,
      role: data.role as 'super_admin' | 'manager' | 'support',
    },
    tableMissing: false,
    dbError: null,
  };
}

export async function getCurrentAdmin() {
  const result = await checkCurrentAdmin();
  return result.admin;
}
