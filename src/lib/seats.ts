import { EVENT_CONFIG } from "@/config/event";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import type { SeatAvailability } from "@/lib/validation";

export async function getSeatAvailability(): Promise<SeatAvailability> {
  if (!isSupabaseConfigured()) {
    return {
      maxSeats: EVENT_CONFIG.MAX_SEATS,
      paidCount: 0,
      pendingCount: 0,
      seatsLeft: EVENT_CONFIG.MAX_SEATS,
      isSoldOut: false,
    };
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.rpc("get_seat_counts", {
      p_max_seats: EVENT_CONFIG.MAX_SEATS,
    });

    if (error || !data || !Array.isArray(data) || data.length === 0) {
      return {
        maxSeats: EVENT_CONFIG.MAX_SEATS,
        paidCount: 0,
        pendingCount: 0,
        seatsLeft: EVENT_CONFIG.MAX_SEATS,
        isSoldOut: false,
      };
    }

    const row = data[0] as {
      paid_count: number;
      pending_count: number;
      seats_left: number;
      is_sold_out: boolean;
    };

    return {
      maxSeats: EVENT_CONFIG.MAX_SEATS,
      paidCount: row.paid_count ?? 0,
      pendingCount: row.pending_count ?? 0,
      seatsLeft: row.seats_left ?? EVENT_CONFIG.MAX_SEATS,
      isSoldOut: Boolean(row.is_sold_out),
    };
  } catch {
    return {
      maxSeats: EVENT_CONFIG.MAX_SEATS,
      paidCount: 0,
      pendingCount: 0,
      seatsLeft: EVENT_CONFIG.MAX_SEATS,
      isSoldOut: false,
    };
  }
}
