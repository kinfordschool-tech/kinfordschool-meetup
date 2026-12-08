import { NextResponse } from "next/server";
import { EVENT_CONFIG } from "@/lib/config";
import { fetchCashfreeOrder } from "@/lib/cashfree";
import {
  getSupabaseAdmin,
  isSupabaseConfigured,
  type RegistrationRow,
} from "@/lib/supabase";
import { sendBookingInviteEmailIfNeeded } from "@/lib/ticket-email";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderId = searchParams.get("order_id");

  if (!orderId) {
    return NextResponse.json({ error: "Missing order_id" }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("registrations")
    .select("*")
    .eq("cashfree_order_id", orderId)
    .order("is_booker", { ascending: false })
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }

  if (!data || data.length === 0) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  let rows = data as RegistrationRow[];
  const currentStatus = rows[0].payment_status;

  if (currentStatus !== "paid" && currentStatus !== "needs_refund") {
    const cfOrder = await fetchCashfreeOrder(orderId);
    if (cfOrder?.order_status === "PAID") {
      const { data: confirmedRows } = await supabase.rpc(
        "confirm_registration_payment",
        {
          p_order_id: orderId,
          p_max_seats: EVENT_CONFIG.MAX_SEATS,
        }
      );
      if (Array.isArray(confirmedRows) && confirmedRows.length > 0) {
        rows = confirmedRows as RegistrationRow[];
        if (rows[0].payment_status === "paid") {
          await sendBookingInviteEmailIfNeeded(rows);
        }
      }
    } else if (
      cfOrder &&
      (cfOrder.order_status === "EXPIRED" ||
        cfOrder.order_status === "TERMINATED") &&
      currentStatus === "pending"
    ) {
      await supabase
        .from("registrations")
        .update({ payment_status: "failed" })
        .eq("cashfree_order_id", orderId)
        .eq("payment_status", "pending");

      rows = rows.map((r) => ({ ...r, payment_status: "failed" }));
    }
  }

  const booker = rows.find((r) => r.is_booker) ?? rows[0];
  const totalAmount = rows.reduce((sum, r) => sum + r.amount, 0);

  return NextResponse.json(
    {
      status: booker.payment_status,
      order_id: booker.cashfree_order_id,
      email: booker.email,
      tickets_count: rows.length,
      total_amount: totalAmount,
      tickets: rows.map((r) => ({
        full_name: r.full_name,
        ticket_id: r.ticket_id,
      })),
    },
    {
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}
