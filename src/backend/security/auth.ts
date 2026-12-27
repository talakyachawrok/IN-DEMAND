import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/backend/supabase/server';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';

export interface AuthSession {
  userId: string;
  email: string;
  fullName?: string;
}

export interface AdminSession extends AuthSession {
  role: 'super_admin' | 'manager' | 'support';
}

export async function getCurrentUser(): Promise<AuthSession | null> {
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

export async function getCurrentAdmin(): Promise<AdminSession | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  const adminClient = createAdminSupabaseClient();
  const client = adminClient || (await createServerSupabaseClient());
  if (!client) return null;

  const { data, error } = await client
    .from('admin_users')
    .select('role, is_active, full_name')
    .eq('user_id', user.userId)
    .maybeSingle();

  if (error || !data || !data.is_active) return null;

  return {
    ...user,
    fullName: data.full_name || user.fullName,
    role: data.role as AdminSession['role'],
  };
}

export async function requireUser(): Promise<
  { session: AuthSession; response?: never } | { session?: never; response: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      response: NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      ),
    };
  }
  return { session: user };
}

export async function requireAdmin(): Promise<
  { session: AdminSession; response?: never } | { session?: never; response: NextResponse }
> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return {
      response: NextResponse.json(
        { error: 'Unauthorized: Administrator access required' },
        { status: 403 }
      ),
    };
  }
  return { session: admin };
}
