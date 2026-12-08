import { NextResponse } from "next/server";
import { getSeatAvailability } from "@/lib/seats";

export const dynamic = "force-dynamic";

export async function GET() {
  const availability = await getSeatAvailability();
  return NextResponse.json(availability, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
