import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/admin-auth";
import { getTicketPricing, updateTicketPricing } from "@/lib/settings";
import { isSupabaseConfigured } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const priceSchema = z.object({
  price: z.coerce
    .number({ error: "Ticket price must be a whole number." })
    .int("Ticket price must be a whole number.")
    .min(1, "Ticket price must be at least ₹1.")
    .max(10000, "Ticket price cannot exceed ₹10,000."),
  regularPrice: z
    .union([
      z.literal(""),
      z.null(),
      z.coerce
        .number({ error: "Regular price must be a whole number." })
        .int("Regular price must be a whole number.")
        .min(1, "Regular price must be at least ₹1.")
        .max(10000, "Regular price cannot exceed ₹10,000."),
    ])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
});

async function isAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSession(token);
}

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pricing = await getTicketPricing();
  return NextResponse.json(pricing, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

export async function PUT(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = priceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid price values." },
      { status: 400 }
    );
  }

  try {
    const updated = await updateTicketPricing(
      parsed.data.price,
      parsed.data.regularPrice
    );
    return NextResponse.json(updated);
  } catch (err) {
    console.error("Failed to update ticket pricing:", err);
    return NextResponse.json(
      { error: "Could not save ticket price." },
      { status: 500 }
    );
  }
}
