import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getSupabaseAdmin,
  isSupabaseConfigured,
  type RegistrationRow,
} from "@/lib/supabase";
import { sendTicketEmailIfNeeded } from "@/lib/ticket-email";

const updateSchema = z.object({
  action: z.enum(["mark_paid", "mark_cancelled", "resend_ticket"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();

  if (parsed.data.action === "resend_ticket") {
    const { data: existing, error } = await supabase
      .from("registrations")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error || !existing) {
      return NextResponse.json(
        { error: "Registration not found." },
        { status: 404 }
      );
    }

    const reg = existing as RegistrationRow;
    if (reg.payment_status !== "paid") {
      return NextResponse.json(
        { error: "Ticket email can only be sent for paid registrations." },
        { status: 400 }
      );
    }

    const result = await sendTicketEmailIfNeeded(reg, { forceResend: true });
    if (!result.sent) {
      return NextResponse.json(
        { error: result.error || "Could not send ticket email." },
        { status: 502 }
      );
    }

    const { data: refreshed } = await supabase
      .from("registrations")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    return NextResponse.json({ registration: refreshed ?? reg });
  }

  if (parsed.data.action === "mark_paid") {
    const { data: existing } = await supabase
      .from("registrations")
      .select("cashfree_order_id")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json(
        { error: "Registration not found." },
        { status: 404 }
      );
    }

    const { data: confirmedRows, error } = await supabase.rpc(
      "confirm_registration_payment",
      { p_order_id: existing.cashfree_order_id }
    );

    if (error || !Array.isArray(confirmedRows) || confirmedRows.length === 0) {
      return NextResponse.json(
        { error: "Could not mark registration as paid." },
        { status: 500 }
      );
    }

    const confirmed = confirmedRows[0] as RegistrationRow;
    await sendTicketEmailIfNeeded(confirmed);

    const { data: refreshed } = await supabase
      .from("registrations")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    return NextResponse.json({ registration: refreshed ?? confirmed });
  }

  // mark_cancelled -> sets status to 'failed' (releases seat)
  const { data, error } = await supabase
    .from("registrations")
    .update({
      payment_status: "failed",
      paid_at: null,
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: "Could not cancel registration." },
      { status: 500 }
    );
  }

  return NextResponse.json({ registration: data });
}
