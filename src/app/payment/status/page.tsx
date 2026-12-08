import type { Metadata } from "next";
import { EVENT_CONFIG } from "@/lib/config";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import {
  PaymentStatusView,
  type PaymentStatusData,
} from "@/components/PaymentStatusView";
import { fetchCashfreeOrder } from "@/lib/cashfree";
import {
  getSupabaseAdmin,
  isSupabaseConfigured,
  type RegistrationRow,
} from "@/lib/supabase";
import { sendBookingInviteEmailIfNeeded } from "@/lib/ticket-email";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Payment Status",
  description: `Payment status for ${EVENT_CONFIG.EVENT_NAME} (${EVENT_CONFIG.ORGANISER_BYLINE}).`,
  robots: { index: false, follow: false },
};

interface PaymentStatusPageProps {
  searchParams: Promise<{ order_id?: string }>;
}

export default async function PaymentStatusPage({
  searchParams,
}: PaymentStatusPageProps) {
  const { order_id: orderId } = await searchParams;

  let initialData: PaymentStatusData = { status: "not_found" };

  if (orderId && isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from("registrations")
      .select("*")
      .eq("cashfree_order_id", orderId)
      .order("is_booker", { ascending: false })
      .order("created_at", { ascending: true });

    if (data && data.length > 0) {
      let rows = data as RegistrationRow[];
      const currentStatus = rows[0].payment_status;

      if (currentStatus !== "paid" && currentStatus !== "needs_refund") {
        const cfOrder = await fetchCashfreeOrder(orderId);
        if (cfOrder?.order_status === "PAID") {
          const { data: confirmedRows } = await supabase.rpc(
            "confirm_registration_payment",
            {
              p_order_id: orderId,
              p_max_seats: EVENT_CONFIG.MAX_SEATS,
            }
          );
          if (Array.isArray(confirmedRows) && confirmedRows.length > 0) {
            rows = confirmedRows as RegistrationRow[];
            if (rows[0].payment_status === "paid") {
              await sendBookingInviteEmailIfNeeded(rows);
            }
          }
        } else if (
          cfOrder &&
          (cfOrder.order_status === "EXPIRED" ||
            cfOrder.order_status === "TERMINATED") &&
          currentStatus === "pending"
        ) {
          await supabase
            .from("registrations")
            .update({ payment_status: "failed" })
            .eq("cashfree_order_id", orderId)
            .eq("payment_status", "pending");
          rows = rows.map((r) => ({ ...r, payment_status: "failed" }));
        }
      }

      const booker = rows.find((r) => r.is_booker) ?? rows[0];
      const totalAmount = rows.reduce((sum, r) => sum + r.amount, 0);

      initialData = {
        status: booker.payment_status,
        order_id: booker.cashfree_order_id,
        email: booker.email,
        tickets_count: rows.length,
        total_amount: totalAmount,
        tickets: rows.map((r) => ({
          full_name: r.full_name,
          ticket_id: r.ticket_id,
        })),
      };
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader showRegisterCta={initialData.status !== "paid"} />
      <main className="flex-1 mx-auto w-full max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
        <PaymentStatusView initialData={initialData} />
      </main>
      <SiteFooter />
    </div>
  );
}
