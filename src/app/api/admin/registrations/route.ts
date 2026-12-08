import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { EVENT_CONFIG } from "@/lib/config";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/admin-auth";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export const dynamic = "force-dynamic";

async function isAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSession(token);
}

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const supabase = getSupabaseAdmin();

  await supabase
    .from("registrations")
    .update({ payment_status: "expired" })
    .eq("payment_status", "pending")
    .lte("expires_at", new Date().toISOString());

  const { data, error } = await supabase
    .from("registrations")
    .select("*")
    .order("created_at", { ascending: false })
    .order("booking_id", { ascending: true })
    .order("is_booker", { ascending: false });

  if (error) {
    console.error("Admin registrations fetch error:", error);
    return NextResponse.json(
      { error: "Failed to load registrations." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    maxSeats: EVENT_CONFIG.MAX_SEATS,
    registrations: data ?? [],
  });
}

export async function DELETE(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const bookingId = searchParams.get("booking_id");
  const supabase = getSupabaseAdmin();

  if (bookingId) {
    const { data: deletedRows, error } = await supabase
      .from("registrations")
      .delete()
      .eq("booking_id", bookingId)
      .select("id, ticket_id, full_name, payment_status");

    if (error) {
      console.error("[ADMIN DELETE BOOKING] Failed:", { bookingId, error });
      return NextResponse.json(
        { error: "Failed to delete booking." },
        { status: 500 }
      );
    }

    const count = deletedRows?.length ?? 0;
    console.warn("[ADMIN DELETE BOOKING] Deleted booking", {
      bookingId,
      deletedCount: count,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, deletedCount: count, bookingId });
  }

  const { data: deletedRows, error } = await supabase
    .from("registrations")
    .delete()
    .gte("created_at", "1970-01-01T00:00:00Z")
    .select("id, ticket_id, payment_status");

  if (error) {
    console.error("[ADMIN DELETE ALL] Failed:", error);
    return NextResponse.json(
      { error: "Failed to delete registrations." },
      { status: 500 }
    );
  }

  const count = deletedRows?.length ?? 0;
  console.warn("[ADMIN DELETE ALL] Deleted all registrations", {
    deletedCount: count,
    timestamp: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true, deletedCount: count });
}
