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
        `<div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid #E5E5E7;">
          <span style="font-size:14px; font-weight:600; color:#1A1A1A;">${escapeHtml(r.full_name)}</span>
          <strong style="font-family:monospace; font-size:15px; color:#A02038;">${escapeHtml(r.ticket_id || "")}</strong>
        </div>`
    )
    .join("");

  const text = [
    `Hi ${firstName},`,
    `You're confirmed for ${EVENT_CONFIG.EVENT_NAME}.`,
    `${EVENT_CONFIG.DATE}, ${EVENT_CONFIG.TIME}.`,
    `Organised by ${EVENT_CONFIG.ORGANISER}.`,
    `The venue will be shared on your WhatsApp (${booker.phone}).`,
    `Tickets (${totalTickets}) | Total Paid: ₹${totalAmount}:`,
    ticketLinesText,
    `View your confirmation anytime: ${statusUrl}`,
    `Questions? WhatsApp ${EVENT_CONFIG.CONTACT_PHONE}.`,
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#F7F7F8; padding:32px 16px; color:#1A1A1A;">
      <div style="max-width:520px; margin:0 auto; background:#FFFFFF; border:1px solid #E5E5E7; border-radius:20px; overflow:hidden;">
        <div style="background:#6E1426; color:#FFFFFF; padding:22px 26px; border-bottom:4px solid #E8B040;">
          <p style="margin:0; font-size:20px; font-weight:700; color:#FFFFFF;">${escapeHtml(EVENT_CONFIG.EVENT_NAME)}</p>
          <p style="margin:4px 0 0; font-size:12px; color:#E8B040; font-weight:600;">${escapeHtml(EVENT_CONFIG.ORGANISER_BYLINE)}</p>
        </div>

        <div style="padding:26px; font-size:15px; line-height:1.7; color:#3D3D3D;">
          <p style="margin:0 0 12px; color:#1A1A1A;">Hi ${safeFirstName},</p>
          <p style="margin:0 0 12px;">You're confirmed for <strong style="color:#1A1A1A;">${escapeHtml(EVENT_CONFIG.EVENT_NAME)}</strong>.</p>
          <p style="margin:0 0 12px;">${escapeHtml(EVENT_CONFIG.DATE)}, ${escapeHtml(EVENT_CONFIG.TIME)}.</p>
          <p style="margin:0 0 16px;">The venue will be shared on your WhatsApp (${safePhone}).</p>

          <div style="background:#F7F7F8; border:1px solid #E5E5E7; border-radius:12px; padding:14px 18px; margin-bottom:18px;">
            <p style="margin:0 0 8px; font-size:12px; text-transform:uppercase; letter-spacing:0.06em; color:#6B6B6B;">
              ${totalTickets} ${totalTickets === 1 ? "Ticket" : "Tickets"} · Total Paid: ₹${totalAmount}
            </p>
            ${ticketItemsHtml}
          </div>

          <p style="margin:0 0 18px;">
            <a href="${escapeHtml(statusUrl)}" style="display:inline-block; background:#A02038; color:#FFFFFF; text-decoration:none; padding:10px 20px; border-radius:999px; font-size:13px; font-weight:600;">
              View confirmation
            </a>
          </p>

          <p style="margin:0 0 6px; font-size:14px; color:#6B6B6B;">${escapeHtml(EVENT_CONFIG.ORGANISER_BYLINE)}.</p>
          <p style="margin:0; font-size:14px; color:#6B6B6B;">Questions? WhatsApp ${escapeHtml(EVENT_CONFIG.CONTACT_PHONE)}.</p>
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
      subject: "You're invited: Founders Roundtable",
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
