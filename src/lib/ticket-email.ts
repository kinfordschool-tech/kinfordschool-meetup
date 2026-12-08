import { Resend } from "resend";
import QRCode from "qrcode";
import { EVENT_CONFIG } from "@/lib/config";
import { getSupabaseAdmin, type RegistrationRow } from "@/lib/supabase";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendTicketEmailIfNeeded(
  registration: RegistrationRow,
  options?: { forceResend?: boolean }
): Promise<{ sent: boolean; error?: string }> {
  if (!options?.forceResend && registration.email_sent_at) {
    return { sent: true };
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("RESEND_API_KEY is not set; skipping ticket email.");
    return { sent: false, error: "RESEND_API_KEY not configured" };
  }

  if (!registration.ticket_id) {
    return { sent: false, error: "Missing ticket_id" };
  }

  const from =
    process.env.EMAIL_FROM ||
    `${EVENT_CONFIG.EVENT_NAME} <tickets@kinfordschool.com>`;
  const replyTo =
    process.env.EMAIL_REPLY_TO || EVENT_CONFIG.CONTACT_EMAIL;

  try {
    const qrBuffer = await QRCode.toBuffer(registration.ticket_id, {
      type: "png",
      width: 240,
      margin: 2,
      color: {
        dark: "#2C1810",
        light: "#FAF6F0",
      },
    });

    const resend = new Resend(apiKey);
    const safeName = escapeHtml(registration.full_name);
    const safeTicket = escapeHtml(registration.ticket_id);

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#FAF6F0; padding:32px 16px; color:#2C1810;">
        <div style="max-width:540px; margin:0 auto; background:#FFFFFF; border:1px solid #E6DACB; border-radius:20px; overflow:hidden;">
          <div style="background:#2C1810; color:#FAF6F0; padding:24px 28px;">
            <p style="margin:0; font-size:12px; letter-spacing:0.08em; text-transform:uppercase; color:#FEF3C7;">
              ${escapeHtml(EVENT_CONFIG.ORGANISER_BYLINE)}
            </p>
            <h1 style="margin:6px 0 0; font-size:24px; font-weight:700; color:#FFFFFF;">
              ${escapeHtml(EVENT_CONFIG.EVENT_NAME)}
            </h1>
          </div>

          <div style="padding:28px;">
            <p style="margin:0 0 12px; font-size:16px;">Hi ${safeName},</p>
            <p style="margin:0 0 20px; font-size:14px; line-height:1.6; color:#6B4E3D;">
              Your seat is confirmed. Show this ticket ID or QR code at check-in on Sunday morning.
            </p>

            <div style="background:#FAF6F0; border:1px solid #E6DACB; border-radius:14px; padding:18px; margin-bottom:22px;">
              <p style="margin:0 0 6px; font-size:12px; text-transform:uppercase; letter-spacing:0.06em; color:#6B4E3D;">
                Ticket ID
              </p>
              <p style="margin:0 0 14px; font-size:22px; font-weight:700; font-family:monospace; color:#2C1810;">
                ${safeTicket}
              </p>
              <p style="margin:0 0 6px; font-size:14px;"><strong>Date:</strong> ${escapeHtml(EVENT_CONFIG.DATE)}</p>
              <p style="margin:0 0 6px; font-size:14px;"><strong>Time:</strong> ${escapeHtml(EVENT_CONFIG.TIME)}</p>
              <p style="margin:0; font-size:14px;"><strong>Venue:</strong> Venue details will follow by email and WhatsApp</p>
            </div>

            <div style="text-align:center; margin-bottom:22px;">
              <img src="cid:ticket-qr" alt="Ticket QR Code ${safeTicket}" width="180" height="180" style="border-radius:12px; border:1px solid #E6DACB;" />
            </div>

            <p style="margin:0; font-size:13px; line-height:1.6; color:#6B4E3D;">
              Questions? Call or WhatsApp us at <strong>${escapeHtml(EVENT_CONFIG.CONTACT_PHONE)}</strong> or reply to this email (${escapeHtml(replyTo)}).
            </p>
          </div>

          <div style="background:#F3ECE1; padding:16px 28px; font-size:12px; color:#6B4E3D;">
            ${escapeHtml(EVENT_CONFIG.ORGANISER_BYLINE)}
          </div>
        </div>
      </div>
    `;

    const { error } = await resend.emails.send({
      from,
      to: registration.email,
      replyTo,
      subject: `Your seat is confirmed | ${EVENT_CONFIG.EVENT_NAME}`,
      html,
      attachments: [
        {
          filename: `${registration.ticket_id}.png`,
          content: qrBuffer,
          contentId: "ticket-qr",
        },
      ],
    });

    if (error) {
      console.error("Resend email error:", error);
      return { sent: false, error: error.message };
    }

    const supabase = getSupabaseAdmin();
    await supabase
      .from("registrations")
      .update({ email_sent_at: new Date().toISOString() })
      .eq("id", registration.id);

    return { sent: true };
  } catch (err) {
    console.error("Ticket email send failed:", err);
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Unknown email error",
    };
  }
}
