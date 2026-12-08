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
import { sendTicketEmailIfNeeded } from "@/lib/ticket-email";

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
      .maybeSingle();

    if (data) {
      let reg = data as RegistrationRow;

      if (reg.payment_status !== "paid" && reg.payment_status !== "needs_refund") {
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
            reg = confirmedRows[0] as RegistrationRow;
            if (reg.payment_status === "paid") {
              await sendTicketEmailIfNeeded(reg);
            }
          }
        } else if (
          cfOrder &&
          (cfOrder.order_status === "EXPIRED" ||
            cfOrder.order_status === "TERMINATED") &&
          reg.payment_status === "pending"
        ) {
          await supabase
            .from("registrations")
            .update({ payment_status: "failed" })
            .eq("id", reg.id)
            .eq("payment_status", "pending");
          reg.payment_status = "failed";
        }
      }

      initialData = {
        status: reg.payment_status,
        order_id: reg.cashfree_order_id,
        full_name: reg.full_name,
        email: reg.email,
        ticket_id: reg.ticket_id,
        amount: reg.amount,
        price_tier: reg.price_tier,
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
