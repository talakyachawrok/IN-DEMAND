import { Request, Response, NextFunction } from 'express';
import { createClient } from '@supabase/supabase-js';
import { createAdminSupabaseClient } from '../supabase/admin';

export interface AuthSession {
  userId: string;
  email: string;
  fullName?: string;
}

export interface AdminSession extends AuthSession {
  role: 'super_admin' | 'manager' | 'support';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthSession;
      admin?: AdminSession;
      rawBody?: Buffer;
    }
  }
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

export async function resolveUserFromRequest(req: Request): Promise<AuthSession | null> {
  const token = getBearerToken(req);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY;
  if (!token || !url || !anonKey) return null;

  const supabase = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user || !user.email) return null;

  return {
    userId: user.id,
    email: user.email,
    fullName: (user.user_metadata?.full_name as string) || undefined,
  };
}

export async function requireUserMiddleware(req: Request, res: Response, next: NextFunction) {
  const user = await resolveUserFromRequest(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  req.user = user;
  next();
}

export async function requireAdminMiddleware(req: Request, res: Response, next: NextFunction) {
  const user = await resolveUserFromRequest(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const adminClient = createAdminSupabaseClient();
  if (!adminClient) {
    res.status(503).json({ error: 'Supabase service role credentials are not configured.' });
    return;
  }

  const { data, error } = await adminClient
    .from('admin_users')
    .select('role, is_active, full_name')
    .eq('user_id', user.userId)
    .maybeSingle();

  if (error || !data || !data.is_active) {
    res.status(403).json({ error: 'Unauthorized: Administrator access required' });
    return;
  }

  req.user = user;
  req.admin = {
    ...user,
    fullName: data.full_name || user.fullName,
    role: data.role as AdminSession['role'],
  };
  next();
}
