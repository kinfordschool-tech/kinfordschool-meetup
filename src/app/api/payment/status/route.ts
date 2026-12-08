import { NextResponse } from "next/server";
import { EVENT_CONFIG } from "@/lib/config";
import { fetchCashfreeOrder } from "@/lib/cashfree";
import {
  getSupabaseAdmin,
  isSupabaseConfigured,
  type RegistrationRow,
} from "@/lib/supabase";
import { sendTicketEmailIfNeeded } from "@/lib/ticket-email";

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
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  let reg = data as RegistrationRow;

  if (reg.payment_status !== "paid" && reg.payment_status !== "needs_refund") {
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
        reg = confirmedRows[0] as RegistrationRow;
        if (reg.payment_status === "paid") {
          await sendTicketEmailIfNeeded(reg);
        }
      }
    } else if (
      cfOrder &&
      (cfOrder.order_status === "EXPIRED" ||
        cfOrder.order_status === "TERMINATED") &&
      reg.payment_status === "pending"
    ) {
      await supabase
        .from("registrations")
        .update({ payment_status: "failed" })
        .eq("id", reg.id)
        .eq("payment_status", "pending");
      reg.payment_status = "failed";
    }
  }

  return NextResponse.json(
    {
      status: reg.payment_status,
      order_id: reg.cashfree_order_id,
      full_name: reg.full_name,
      email: reg.email,
      ticket_id: reg.ticket_id,
      amount: reg.amount,
      price_tier: reg.price_tier,
    },
    {
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}
