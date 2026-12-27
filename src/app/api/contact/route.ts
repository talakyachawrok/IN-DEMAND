import { NextRequest, NextResponse } from 'next/server';
import { contactTicketSchema } from '@/backend/security/validation';
import { checkRateLimit, getClientIp } from '@/backend/security/rate-limit';
import { createAdminSupabaseClient } from '@/backend/supabase/admin';
import { generateTicketNumber } from '@/lib/utils';
import { getCurrentUser } from '@/backend/security/auth';
import { sendTransactionalEmail } from '@/backend/email/client';
import { createAdminNotification } from '@/backend/services/audit';

export async function POST(request: NextRequest) {
  const rl = checkRateLimit(`contact:${getClientIp(request)}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many inquiries. Please wait a moment.' }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = contactTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Please complete all required fields.' },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: 'Support ticket storage requires Supabase configuration.' },
      { status: 503 }
    );
  }

  const user = await getCurrentUser();
  const ticketNumber = generateTicketNumber();

  const { error } = await admin.from('support_tickets').insert({
    ticket_number: ticketNumber,
    user_id: user?.userId || null,
    name: parsed.data.name,
    email: parsed.data.email.toLowerCase(),
    order_number: parsed.data.order_number || null,
    subject: parsed.data.subject,
    message: parsed.data.message,
    status: 'open',
  });

  if (error) {
    return NextResponse.json({ error: 'Failed to submit inquiry.' }, { status: 500 });
  }

  await createAdminNotification({
    type: 'support_ticket',
    title: `New Support Ticket: ${ticketNumber}`,
    message: `${parsed.data.name}: ${parsed.data.subject}`,
    metadata: { ticketNumber, email: parsed.data.email },
  });

  await sendTransactionalEmail({
    to: parsed.data.email,
    template: 'support_ticket_received',
    subject: `We received your request (${ticketNumber}) | IN DEMAND`,
    title: 'Support request received',
    bodyHtml: `<p style="font-size:15px;color:#374151;">Hi ${parsed.data.name},</p><p style="font-size:15px;color:#374151;">Thank you for contacting IN DEMAND. Your ticket reference is <strong>${ticketNumber}</strong>. Our support team will reply shortly.</p>`,
  });

  return NextResponse.json({ ok: true, ticketNumber });
}
