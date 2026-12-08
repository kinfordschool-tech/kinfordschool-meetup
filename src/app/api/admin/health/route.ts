import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { checkCashfreeCredentials } from "@/lib/cashfree";

export const dynamic = "force-dynamic";

const REQUIRED_ENV_VARS = [
  "NEXT_PUBLIC_SITE_URL",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "CASHFREE_APP_ID",
  "CASHFREE_SECRET_KEY",
  "CASHFREE_ENV",
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "ADMIN_PASSWORD",
  "ADMIN_SESSION_SECRET",
] as const;

export async function GET() {
  const envChecks = REQUIRED_ENV_VARS.map((name) => ({
    name,
    ok: Boolean(process.env[name] && process.env[name]!.trim().length > 0),
  }));

  const supabaseConnection = { ok: false, message: "Not checked" };
  const tableExists = { ok: false, message: "Not checked" };
  const insertDeleteTest = { ok: false, message: "Not checked" };

  if (!isSupabaseConfigured()) {
    supabaseConnection.message = "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY";
    tableExists.message = "Skipped";
    insertDeleteTest.message = "Skipped";
  } else {
    const supabase = getSupabaseAdmin();

    // 1. Check connection + registrations table existence
    const { error: selectError } = await supabase
      .from("registrations")
      .select("id")
      .limit(1);

    if (!selectError) {
      supabaseConnection.ok = true;
      supabaseConnection.message = "Connected";
      tableExists.ok = true;
      tableExists.message = "registrations table accessible";

      // 2. Test insert + delete using service_role
      const testOrderId = `healthcheck_${Date.now()}`;
      const { data: inserted, error: insertError } = await supabase
        .from("registrations")
        .insert({
          full_name: "Health Check",
          phone: "9999999999",
          email: "healthcheck@example.com",
          age: 25,
          occupation: "Diagnostic",
          source: "Other",
          amount: 199,
          price_tier: "early_bird",
          cashfree_order_id: testOrderId,
          payment_status: "failed",
          expires_at: new Date().toISOString(),
        })
        .select("id")
        .single();

      if (insertError || !inserted) {
        insertDeleteTest.message =
          insertError?.message || "Insert failed";
      } else {
        const { error: deleteError } = await supabase
          .from("registrations")
          .delete()
          .eq("id", inserted.id);

        if (deleteError) {
          insertDeleteTest.message = `Inserted but delete failed: ${deleteError.message}`;
        } else {
          insertDeleteTest.ok = true;
          insertDeleteTest.message = "Insert and delete passed";
        }
      }
    } else {
      const msg = selectError.message || "Unknown error";
      if (msg.toLowerCase().includes("fetch") || msg.toLowerCase().includes("network")) {
        supabaseConnection.message = msg;
      } else {
        supabaseConnection.ok = true;
        supabaseConnection.message = "Connected";
        tableExists.message = `${selectError.code ?? ""} ${msg}`.trim();
      }
      insertDeleteTest.message = "Skipped (table check failed)";
    }
  }

  const cashfreeCheck = await checkCashfreeCredentials();

  return NextResponse.json(
    {
      ok:
        envChecks.every((e) => e.ok) &&
        supabaseConnection.ok &&
        tableExists.ok &&
        insertDeleteTest.ok &&
        cashfreeCheck.ok,
      env: envChecks,
      checks: {
        supabaseConnection,
        tableExists,
        insertDeleteTest,
        cashfree: cashfreeCheck,
      },
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
