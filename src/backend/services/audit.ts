import { createAdminSupabaseClient } from '@/backend/supabase/admin';

export interface AuditLogInput {
  actorUserId?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
  ipAddress?: string | null;
}

export async function writeAuditLog(input: AuditLogInput): Promise<void> {
  const admin = createAdminSupabaseClient();
  if (!admin) return;

  try {
    await admin.from('audit_logs').insert({
      actor_user_id: input.actorUserId || null,
      actor_email: input.actorEmail || null,
      action: input.action,
      entity_type: input.entityType,
      entity_id: input.entityId || null,
      details: input.details || {},
      ip_address: input.ipAddress || null,
    });
  } catch (err) {
    console.error('[AuditLog] Failed to write audit log:', err);
  }
}

export async function createAdminNotification(params: {
  type: string;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const admin = createAdminSupabaseClient();
  if (!admin) return;

  try {
    await admin.from('notifications').insert({
      is_admin_notification: true,
      type: params.type,
      title: params.title,
      message: params.message,
      metadata: params.metadata || {},
    });
  } catch (err) {
    console.error('[Notification] Failed to create admin notification:', err);
  }
}
