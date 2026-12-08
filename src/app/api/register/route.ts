import crypto from "crypto";
import { NextResponse } from "next/server";
import { EVENT_CONFIG } from "@/lib/config";
import { getTicketPricing } from "@/lib/settings";
import { registrationSchema } from "@/lib/validation";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { createCashfreeOrder } from "@/lib/cashfree";

type InternalErrorCode =
  | "db_unreachable"
  | "table_missing"
  | "permission_denied"
  | "seats_full"
  | "duplicate_phone"
  | "cashfree_failed";

function classifySupabaseError(err: {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}): InternalErrorCode {
  const code = (err.code || "").toUpperCase();
  const msg = (err.message || "").toLowerCase();

  if (code === "42501" || msg.includes("permission denied") || msg.includes("rls")) {
    return "permission_denied";
  }
  if (
    code === "42P01" ||
    code === "PGRST202" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the function") ||
    msg.includes("schema cache")
  ) {
    return "table_missing";
  }
  return "db_unreachable";
}

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      console.error("[/api/register] internal_code=db_unreachable", {
        message: "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
      });
      return NextResponse.json(
        { error: "Unable to reserve a seat right now. Please try again." },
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
    const expectedExtraGuests = input.tickets_count - 1;
    if (input.guests.length !== expectedExtraGuests) {
      return NextResponse.json(
        {
          error: `Please fill in details for all ${input.tickets_count} ticket(s).`,
        },
        { status: 400 }
      );
    }

    // Build ordered attendee array: index 0 is booker, rest are extra guests
    const allAttendees = [
      {
        full_name: input.full_name,
        age: input.age,
        occupation: input.occupation,
        phone: input.phone,
        email: input.email,
      },
      ...input.guests.map((g) => ({
        full_name: g.full_name,
        age: g.age,
        occupation: g.occupation,
        phone: g.phone || input.phone,
        email: g.email || input.email,
      })),
    ];

    // Price & tier ALWAYS come from the database settings on the server, never from the client
    const pricing = await getTicketPricing();
    const unitAmount = pricing.price;
    const totalAmount = unitAmount * allAttendees.length;
    const priceTier = pricing.priceTier;
    const orderId = `cmc_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;

    const supabase = getSupabaseAdmin();
    const { data: reserveRows, error: reserveError } = await supabase.rpc(
      "reserve_booking_seats",
      {
        p_booker_phone: input.phone,
        p_booker_email: input.email,
        p_source: input.source,
        p_unit_amount: unitAmount,
        p_price_tier: priceTier,
        p_cashfree_order_id: orderId,
        p_guests: allAttendees,
        p_max_seats: EVENT_CONFIG.MAX_SEATS,
        p_hold_minutes: EVENT_CONFIG.PENDING_HOLD_MINUTES,
      }
    );

    if (reserveError) {
      const internalCode = classifySupabaseError(reserveError);
      console.error(`[/api/register] internal_code=${internalCode}`, {
        message: reserveError.message,
        code: reserveError.code,
        details: reserveError.details,
        hint: reserveError.hint,
      });
      return NextResponse.json(
        { error: "Unable to reserve a seat right now. Please try again." },
        { status: 500 }
      );
    }

    if (!Array.isArray(reserveRows) || reserveRows.length === 0) {
      console.error("[/api/register] internal_code=db_unreachable", {
        message: "reserve_booking_seats returned empty result",
      });
      return NextResponse.json(
        { error: "Unable to reserve a seat right now. Please try again." },
        { status: 500 }
      );
    }

    const reservation = reserveRows[0] as {
      ok: boolean;
      reason: string;
      booking_id: string | null;
      expires_at: string | null;
      seats_left: number;
    };

    if (!reservation.ok || !reservation.booking_id || !reservation.expires_at) {
      if (reservation.reason === "DUPLICATE_PHONE") {
        console.warn("[/api/register] internal_code=duplicate_phone", {
          orderId,
        });
        return NextResponse.json(
          { error: "This number is already registered" },
          { status: 409 }
        );
      }

      if (reservation.reason === "INSUFFICIENT_SEATS") {
        console.warn("[/api/register] internal_code=seats_full", {
          reason: reservation.reason,
          requested: allAttendees.length,
          seatsLeft: reservation.seats_left,
        });
        return NextResponse.json(
          {
            error:
              reservation.seats_left > 0
                ? `Only ${reservation.seats_left} seat(s) available right now. Please reduce the number of tickets.`
                : "Sorry, all 30 seats are taken",
          },
          { status: 409 }
        );
      }

      console.warn("[/api/register] internal_code=seats_full", {
        reason: reservation.reason,
      });
      return NextResponse.json(
        { error: "Sorry, all 30 seats are taken" },
        { status: 409 }
      );
    }

    try {
      const cfOrder = await createCashfreeOrder({
        orderId,
        amount: totalAmount,
        customerId: reservation.booking_id,
        customerName: input.full_name,
        customerEmail: input.email,
        customerPhone: input.phone,
        expiresAtIso: new Date(reservation.expires_at).toISOString(),
      });

      return NextResponse.json({
        order_id: cfOrder.order_id,
        payment_session_id: cfOrder.payment_session_id,
        booking_id: reservation.booking_id,
      });
    } catch (cfErr) {
      console.error("[/api/register] internal_code=cashfree_failed", {
        message: cfErr instanceof Error ? cfErr.message : String(cfErr),
        orderId,
      });

      await supabase
        .from("registrations")
        .update({ payment_status: "failed" })
        .eq("cashfree_order_id", orderId)
        .eq("payment_status", "pending");

      return NextResponse.json(
        {
          error:
            "Payment checkout could not be started right now. Please try again.",
        },
        { status: 502 }
      );
    }
  } catch (err) {
    console.error("[/api/register] internal_code=db_unreachable", {
      message: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: "Unable to reserve a seat right now. Please try again." },
      { status: 500 }
    );
  }
}
