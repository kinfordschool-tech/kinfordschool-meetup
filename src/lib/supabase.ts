import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface RegistrationRow {
  id: string;
  created_at: string;
  booking_id: string;
  tickets_count: number;
  is_booker: boolean;
  full_name: string;
  phone: string;
  email: string;
  age: number;
  occupation: string;
  source: string;
  amount: number;
  price_tier: "early_bird" | "regular";
  cashfree_order_id: string;
  payment_status: "pending" | "paid" | "failed" | "expired" | "needs_refund";
  paid_at: string | null;
  expires_at: string;
  ticket_id: string | null;
  email_sent_at: string | null;
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(url && key);
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables."
    );
  }

  cachedClient = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedClient;
}
