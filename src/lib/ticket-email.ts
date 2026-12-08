import { Resend } from "resend";
import { EVENT_CONFIG } from "@/lib/config";
import { getSupabaseAdmin, type RegistrationRow } from "@/lib/supabase";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const INLINE_LOGO_SVG = `<svg width="44" height="44" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="2" y="2" width="60" height="60" rx="16" fill="#2C1810"/>
  <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="15.25" stroke="#B7834F" stroke-opacity="0.3" stroke-width="1.5"/>
  <path d="M24 27C23.4 23.2 24.4 18.8 24 14.5M24.2 21.4C26.2 19.6 28.1 17.6 29.4 15.6M24.4 21.2C26.4 22.8 28.2 24.6 29.2 26.5" stroke="#FAF6F0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M36 27C34.8 24.4 37.2 21.6 35.8 18.8C34.9 17 35.4 15.4 36.6 14.2" stroke="#FAF6F0" stroke-opacity="0.82" stroke-width="1.9" stroke-linecap="round"/>
  <path d="M17.5 31.5H42.5V37.5C42.5 44.1 37.1 48.5 30 48.5C22.9 48.5 17.5 44.1 17.5 37.5V31.5Z" fill="#E8B040"/>
  <path d="M42.5 34.2H45.2C47.8 34.2 49.4 35.9 49.4 38.4C49.4 40.9 47.8 42.6 45.2 42.6H41.6" stroke="#E8B040" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M14 51.5H46" stroke="#FAF6F0" stroke-opacity="0.88" stroke-width="2" stroke-linecap="round"/>
</svg>`;

export async function sendBookingInviteEmailIfNeeded(
  rows: RegistrationRow[],
  options?: { forceResend?: boolean }
): Promise<{ sent: boolean; error?: string }> {
  if (!rows || rows.length === 0) {
    return { sent: false, error: "No registration rows" };
  }

  const booker = rows.find((r) => r.is_booker) ?? rows[0];
  if (!options?.forceResend && booker.email_sent_at) {
    return { sent: true };
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("RESEND_API_KEY is not set; skipping invite email.");
    return { sent: false, error: "RESEND_API_KEY not configured" };
  }

  if (rows.some((r) => !r.ticket_id)) {
    return { sent: false, error: "Missing ticket_id" };
  }

  const from =
    process.env.EMAIL_FROM ||
    `${EVENT_CONFIG.EVENT_NAME} <tickets@kinfordschool.com>`;
  const replyTo =
    process.env.EMAIL_REPLY_TO || EVENT_CONFIG.CONTACT_EMAIL;

  const firstName =
    booker.full_name.trim().split(/\s+/)[0] || booker.full_name;
  const safeFirstName = escapeHtml(firstName);
  const safePhone = escapeHtml(booker.phone);
  const totalTickets = rows.length;
  const totalAmount = rows.reduce((sum, r) => sum + r.amount, 0);
  const rawSiteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || `https://${EVENT_CONFIG.SITE_DOMAIN}`;
  const siteUrl = rawSiteUrl.replace(/\/+$/, "");
  const statusUrl = `${siteUrl}/payment/status?order_id=${encodeURIComponent(
    booker.cashfree_order_id
  )}`;

  const ticketLinesText = rows
    .map((r) => `- ${r.full_name}: ${r.ticket_id}`)
    .join("\n");

  const ticketItemsHtml = rows
    .map(
      (r) =>
        `<div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid #E6DACB;">
          <span style="font-size:14px; font-weight:600; color:#2C1810;">${escapeHtml(r.full_name)}</span>
          <strong style="font-family:monospace; font-size:15px; color:#2C1810;">${escapeHtml(r.ticket_id || "")}</strong>
        </div>`
    )
    .join("");

  const text = [
    `Hi ${firstName},`,
    `You're invited to Coffee Meetup Calicut.`,
    `Sunday, 13 December 2026, 10:00 AM to 12:30 PM.`,
    `The venue will be shared to your WhatsApp (${booker.phone}).`,
    `Tickets (${totalTickets}) | Total Paid: ₹${totalAmount}:`,
    ticketLinesText,
    `View your confirmation anytime: ${statusUrl}`,
    `Organised by Kinford School of Guidance.`,
    `Questions? WhatsApp +91 96563 24645.`,
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#FAF6F0; padding:32px 16px; color:#2C1810;">
      <div style="max-width:520px; margin:0 auto; background:#FFFFFF; border:1px solid #E6DACB; border-radius:20px; overflow:hidden;">
        <div style="background:#2C1810; color:#FAF6F0; padding:22px 26px; display:flex; align-items:center; gap:14px;">
          ${INLINE_LOGO_SVG}
          <div style="margin-left:14px;">
            <p style="margin:0; font-size:18px; font-weight:700; color:#FFFFFF;">Coffee Meetup Calicut</p>
            <p style="margin:3px 0 0; font-size:12px; color:#FEF3C7;">Organised by Kinford School of Guidance</p>
          </div>
        </div>

        <div style="padding:26px; font-size:15px; line-height:1.7; color:#2C1810;">
          <p style="margin:0 0 12px;">Hi ${safeFirstName},</p>
          <p style="margin:0 0 12px;">You're invited to Coffee Meetup Calicut.</p>
          <p style="margin:0 0 12px;">Sunday, 13 December 2026, 10:00 AM to 12:30 PM.</p>
          <p style="margin:0 0 16px;">The venue will be shared to your WhatsApp (${safePhone}).</p>

          <div style="background:#FAF6F0; border:1px solid #E6DACB; border-radius:12px; padding:14px 18px; margin-bottom:18px;">
            <p style="margin:0 0 8px; font-size:12px; text-transform:uppercase; letter-spacing:0.06em; color:#6B4E3D;">
              ${totalTickets} ${totalTickets === 1 ? "Ticket" : "Tickets"} · Total Paid: ₹${totalAmount}
            </p>
            ${ticketItemsHtml}
          </div>

          <p style="margin:0 0 16px;">
            <a href="${escapeHtml(statusUrl)}" style="display:inline-block; background:#2C1810; color:#FAF6F0; text-decoration:none; padding:10px 18px; border-radius:999px; font-size:13px; font-weight:600;">
              View confirmation
            </a>
          </p>

          <p style="margin:0 0 6px; font-size:14px; color:#6B4E3D;">Organised by Kinford School of Guidance.</p>
          <p style="margin:0; font-size:14px; color:#6B4E3D;">Questions? WhatsApp +91 96563 24645.</p>
        </div>
      </div>
    </div>
  `;

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: booker.email,
      replyTo,
      subject: "You're invited | Coffee Meetup Calicut",
      text,
      html,
    });

    if (error) {
      console.error("Resend email error:", error);
      return { sent: false, error: error.message };
    }

    const supabase = getSupabaseAdmin();
    const sentAt = new Date().toISOString();
    await supabase
      .from("registrations")
      .update({ email_sent_at: sentAt })
      .eq("booking_id", booker.booking_id);

    return { sent: true };
  } catch (err) {
    console.error("Invite email send failed:", err);
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Unknown email error",
    };
  }
}

export async function sendTicketEmailIfNeeded(
  registration: RegistrationRow,
  options?: { forceResend?: boolean }
): Promise<{ sent: boolean; error?: string }> {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("registrations")
    .select("*")
    .eq("booking_id", registration.booking_id)
    .order("is_booker", { ascending: false })
    .order("created_at", { ascending: true });

  const rows = (data as RegistrationRow[] | null) ?? [registration];
  return sendBookingInviteEmailIfNeeded(rows, options);
}
