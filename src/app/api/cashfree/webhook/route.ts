import { NextResponse } from "next/server";
import { EVENT_CONFIG } from "@/lib/config";
import { verifyCashfreeWebhookSignature } from "@/lib/cashfree";
import { getSupabaseAdmin, type RegistrationRow } from "@/lib/supabase";
import { sendBookingInviteEmailIfNeeded } from "@/lib/ticket-email";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-webhook-signature");
  const timestamp = request.headers.get("x-webhook-timestamp");

  if (!verifyCashfreeWebhookSignature(rawBody, signature, timestamp)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: {
    type?: string;
    data?: {
      order?: { order_id?: string };
      payment?: { payment_status?: string };
    };
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const orderId = payload?.data?.order?.order_id;
  if (!orderId) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const supabase = getSupabaseAdmin();
  const { data: existingRows, error: fetchError } = await supabase
    .from("registrations")
    .select("*")
    .eq("cashfree_order_id", orderId)
    .order("is_booker", { ascending: false })
    .order("created_at", { ascending: true });

  if (fetchError) {
    console.error("Webhook lookup error:", fetchError);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }

  if (!existingRows || existingRows.length === 0) {
    return NextResponse.json({ ok: true, unknown_order: true });
  }

  const rows = existingRows as RegistrationRow[];
  if (rows.every((r) => r.payment_status === "paid")) {
    return NextResponse.json({ ok: true, already_paid: true });
  }

  const eventType = payload.type || "";
  const paymentStatus = payload.data?.payment?.payment_status || "";

  if (
    eventType === "PAYMENT_SUCCESS_WEBHOOK" ||
    paymentStatus === "SUCCESS"
  ) {
    const { data: confirmedRows, error: confirmError } = await supabase.rpc(
      "confirm_registration_payment",
      {
        p_order_id: orderId,
        p_max_seats: EVENT_CONFIG.MAX_SEATS,
      }
    );

    if (confirmError || !Array.isArray(confirmedRows) || confirmedRows.length === 0) {
      console.error("Webhook confirm payment error:", confirmError);
      return NextResponse.json({ error: "Database update failed" }, { status: 500 });
    }

    const confirmed = confirmedRows as RegistrationRow[];
    if (confirmed[0]?.payment_status === "needs_refund") {
      console.warn("[webhook] Late payment after seat cap reached -> needs_refund", {
        orderId,
        bookingId: confirmed[0].booking_id,
      });
      return NextResponse.json({ ok: true, status: "needs_refund" });
    }

    await sendBookingInviteEmailIfNeeded(confirmed);
    return NextResponse.json({
      ok: true,
      status: "paid",
      tickets: confirmed.map((r) => r.ticket_id),
    });
  }

  if (
    eventType === "PAYMENT_FAILED_WEBHOOK" ||
    eventType === "PAYMENT_USER_DROPPED_WEBHOOK" ||
    paymentStatus === "FAILED" ||
    paymentStatus === "USER_DROPPED"
  ) {
    await supabase
      .from("registrations")
      .update({ payment_status: "failed" })
      .eq("cashfree_order_id", orderId)
      .eq("payment_status", "pending");

    return NextResponse.json({ ok: true, status: "failed" });
  }

  return NextResponse.json({ ok: true });
}
