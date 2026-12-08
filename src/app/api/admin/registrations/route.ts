import { NextResponse } from "next/server";
import { EVENT_CONFIG } from "@/config/event";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const supabase = getSupabaseAdmin();

  // Expire stale pending holds before returning dashboard data
  await supabase
    .from("registrations")
    .update({ payment_status: "expired" })
    .eq("payment_status", "pending")
    .lte("expires_at", new Date().toISOString());

  const { data, error } = await supabase
    .from("registrations")
    .select("*")
    .order("created_at", { ascending: false });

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
