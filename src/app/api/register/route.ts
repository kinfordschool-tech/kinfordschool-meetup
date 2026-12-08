import crypto from "crypto";
import { NextResponse } from "next/server";
import { EVENT_CONFIG, getCurrentPrice, getPriceTier } from "@/lib/config";
import { registrationSchema } from "@/lib/validation";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { createCashfreeOrder } from "@/lib/cashfree";

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Database is not configured yet." },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const parsed = registrationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid registration data.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    // Price & tier ALWAYS come from server config, never from the client
    const amount = getCurrentPrice();
    const priceTier = getPriceTier();
    const orderId = `cmc_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;

    const supabase = getSupabaseAdmin();
    const { data: reserveRows, error: reserveError } = await supabase.rpc(
      "reserve_registration_seat",
      {
        p_full_name: input.full_name,
        p_phone: input.phone,
        p_email: input.email,
        p_age: input.age,
        p_occupation: input.occupation,
        p_source: input.source,
        p_amount: amount,
        p_price_tier: priceTier,
        p_cashfree_order_id: orderId,
        p_max_seats: EVENT_CONFIG.MAX_SEATS,
        p_hold_minutes: EVENT_CONFIG.PENDING_HOLD_MINUTES,
      }
    );

    if (reserveError || !Array.isArray(reserveRows) || reserveRows.length === 0) {
      console.error("Seat reservation RPC error:", reserveError);
      return NextResponse.json(
        { error: "Unable to reserve a seat right now. Please try again." },
        { status: 500 }
      );
    }

    const reservation = reserveRows[0] as {
      ok: boolean;
      reason: string;
      registration_id: string | null;
      expires_at: string | null;
    };

    if (!reservation.ok || !reservation.registration_id || !reservation.expires_at) {
      const message =
        reservation.reason === "DUPLICATE_PHONE"
          ? "This phone number is already registered or has an active checkout."
          : reservation.reason === "SOLD_OUT"
          ? `Sold out! All ${EVENT_CONFIG.MAX_SEATS} seats have been booked.`
          : "All remaining seats are currently held in active checkouts. Please try again in a few minutes.";
      return NextResponse.json({ error: message }, { status: 409 });
    }

    try {
      const cfOrder = await createCashfreeOrder({
        orderId,
        amount,
        customerId: reservation.registration_id,
        customerName: input.full_name,
        customerEmail: input.email,
        customerPhone: input.phone,
        expiresAtIso: new Date(reservation.expires_at).toISOString(),
      });

      return NextResponse.json({
        order_id: cfOrder.order_id,
        payment_session_id: cfOrder.payment_session_id,
        registration_id: reservation.registration_id,
      });
    } catch (cfErr) {
      console.error("Cashfree order creation failed:", cfErr);
      await supabase
        .from("registrations")
        .update({ payment_status: "failed" })
        .eq("id", reservation.registration_id)
        .eq("payment_status", "pending");

      return NextResponse.json(
        {
          error:
            "Payment gateway could not be initialized. Your seat was not charged; please try again.",
        },
        { status: 502 }
      );
    }
  } catch (err) {
    console.error("Unexpected /api/register error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
