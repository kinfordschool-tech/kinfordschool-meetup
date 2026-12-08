import { EVENT_CONFIG, type PriceTier } from "@/lib/config";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export interface TicketPricing {
  price: number;
  regularPrice: number | null;
  priceTier: PriceTier;
}

function parsePositiveInt(val: string | undefined): number | null {
  if (!val) return null;
  const num = Number(val);
  if (!Number.isInteger(num) || num < 1 || num > 10000) return null;
  return num;
}

export async function getTicketPricing(): Promise<TicketPricing> {
  const defaultPrice = EVENT_CONFIG.EARLY_BIRD_PRICE;
  const defaultRegular = EVENT_CONFIG.REGULAR_PRICE;

  if (!isSupabaseConfigured()) {
    return {
      price: defaultPrice,
      regularPrice: defaultRegular,
      priceTier: "early_bird",
    };
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("settings")
      .select("key, value")
      .in("key", ["ticket_price", "regular_price"]);

    if (error || !data) {
      return {
        price: defaultPrice,
        regularPrice: defaultRegular,
        priceTier: "early_bird",
      };
    }

    const map = new Map<string, string>();
    for (const row of data) {
      map.set(row.key, row.value);
    }

    const price = parsePositiveInt(map.get("ticket_price")) ?? defaultPrice;
    const hasRegularRow = map.has("regular_price");
    const rawRegular = map.get("regular_price");
    const regularPrice = hasRegularRow
      ? rawRegular === ""
        ? null
        : parsePositiveInt(rawRegular)
      : defaultRegular;

    const priceTier: PriceTier =
      regularPrice !== null && price < regularPrice ? "early_bird" : "regular";

    return { price, regularPrice, priceTier };
  } catch {
    return {
      price: defaultPrice,
      regularPrice: defaultRegular,
      priceTier: "early_bird",
    };
  }
}

export async function updateTicketPricing(
  price: number,
  regularPrice: number | null
): Promise<TicketPricing> {
  const supabase = getSupabaseAdmin();
  const now = new Date().toISOString();

  const { error } = await supabase.from("settings").upsert(
    [
      { key: "ticket_price", value: String(price), updated_at: now },
      {
        key: "regular_price",
        value: regularPrice === null ? "" : String(regularPrice),
        updated_at: now,
      },
    ],
    { onConflict: "key" }
  );

  if (error) {
    throw new Error(error.message);
  }

  return {
    price,
    regularPrice,
    priceTier:
      regularPrice !== null && price < regularPrice ? "early_bird" : "regular",
  };
}
