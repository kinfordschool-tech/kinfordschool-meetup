import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { EVENT_CONFIG } from "@/lib/config";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/admin-auth";
import {
  getSupabaseAdmin,
  isSupabaseConfigured,
  type RegistrationRow,
} from "@/lib/supabase";
import { sendTicketEmailIfNeeded } from "@/lib/ticket-email";

const updateSchema = z.object({
  action: z.enum(["mark_paid", "mark_cancelled", "resend_ticket"]),
});

async function isAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSession(token);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
      {
        p_order_id: existing.cashfree_order_id,
        p_max_seats: EVENT_CONFIG.MAX_SEATS,
      }
    );

    if (error || !Array.isArray(confirmedRows) || confirmedRows.length === 0) {
      return NextResponse.json(
        { error: "Could not mark registration as paid." },
        { status: 500 }
      );
    }

    const confirmed = confirmedRows[0] as RegistrationRow;
    if (confirmed.payment_status === "paid") {
      await sendTicketEmailIfNeeded(confirmed);
    }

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

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const supabase = getSupabaseAdmin();

  const { data: deleted, error } = await supabase
    .from("registrations")
    .delete()
    .eq("id", id)
    .select("id, full_name, phone, ticket_id, payment_status")
    .maybeSingle();

  if (error) {
    console.error("[ADMIN DELETE ROW] Failed:", { id, error });
    return NextResponse.json(
      { error: "Could not delete registration." },
      { status: 500 }
    );
  }

  if (!deleted) {
    return NextResponse.json(
      { error: "Registration not found." },
      { status: 404 }
    );
  }

  console.warn("[ADMIN DELETE ROW] Deleted registration", {
    id: deleted.id,
    ticket_id: deleted.ticket_id,
    full_name: deleted.full_name,
    payment_status: deleted.payment_status,
    timestamp: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true, id: deleted.id });
}
