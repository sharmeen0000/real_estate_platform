import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../config/environment';

const escapeHtml = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

let transporter: Transporter | null = null;

/**
 * Production uses the configured SMTP account. Outside production mail is NEVER sent
 * (messages are only logged) unless EMAIL_DEV_SEND=true is set explicitly.
 */
const getTransporter = (): { transport: Transporter; live: boolean } => {
  const live = env.NODE_ENV === 'production' || process.env.EMAIL_DEV_SEND === 'true';
  if (!transporter) {
    transporter =
      live && process.env.SMTP_HOST
        ? nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT) || 587,
            secure: process.env.SMTP_SECURE === 'true',
            auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
          })
        : nodemailer.createTransport({ jsonTransport: true });
  }
  return { transport: transporter, live: live && !!process.env.SMTP_HOST };
};

const layout = (title: string, body: string): string => `
<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden">
  <div style="background:#0B0F17;color:#fff;padding:18px 24px;font-size:18px;font-weight:700">Apna<span style="color:#C5A059">Property</span></div>
  <div style="padding:24px"><h2 style="margin:0 0 12px;font-size:18px">${escapeHtml(title)}</h2>${body}</div>
</div>`;

/** Fire-and-forget: mail failures must never break a lead submission. */
export const sendMail = async (to: string | undefined, subject: string, html: string): Promise<void> => {
  if (!to) return;
  try {
    const { transport, live } = getTransporter();
    const from = `"${process.env.EMAIL_FROM_NAME || 'ApnaProperty'}" <${process.env.EMAIL_FROM_ADDRESS || 'no-reply@apnaproperty.com'}>`;
    await transport.sendMail({ from, to, subject, html });
    if (!live) console.log(`[mail:dev-not-sent] "${subject}"`);
  } catch (err) {
    console.error('[mail] delivery failed:', err instanceof Error ? err.message : 'unknown error');
  }
};

export const notifyAdminNewLead = (lead: { referenceCode: string; fullName: string; phone: string; email: string; message: string; propertyTitle?: string }): void => {
  void sendMail(
    process.env.ADMIN_NOTIFICATION_EMAIL,
    `New lead ${lead.referenceCode}`,
    layout('New lead received', `<p><strong>${escapeHtml(lead.fullName)}</strong> · ${escapeHtml(lead.phone)} · ${escapeHtml(lead.email)}</p>${lead.propertyTitle ? `<p>Property: ${escapeHtml(lead.propertyTitle)}</p>` : ''}<p>${escapeHtml(lead.message)}</p>`)
  );
};

export const sendAppointmentUpdate = (a: { to: string; fullName: string; propertyTitle: string; when: Date; status: string; reference: string }): void => {
  const when = a.when.toLocaleString('en-PK', { dateStyle: 'full', timeStyle: 'short' });
  void sendMail(
    a.to,
    `Your viewing ${a.status.toLowerCase()} (${a.reference})`,
    layout(`Viewing ${a.status.toLowerCase()}`, `<p>Hello ${escapeHtml(a.fullName)},</p><p>Your viewing of <strong>${escapeHtml(a.propertyTitle)}</strong> is <strong>${escapeHtml(a.status.toLowerCase())}</strong> for ${escapeHtml(when)}.</p><p>Reference: ${escapeHtml(a.reference)}</p>`)
  );
};
