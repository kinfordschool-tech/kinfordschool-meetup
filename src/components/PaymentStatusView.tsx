"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Loader2,
  MessageCircle,
  RotateCcw,
  Ticket,
  XCircle,
} from "lucide-react";
import { EVENT_CONFIG } from "@/lib/config";
import { clearPendingOrderId } from "@/lib/pending-order";

export interface TicketSummary {
  full_name: string;
  ticket_id: string | null;
}

export interface PaymentStatusData {
  status:
    | "pending"
    | "paid"
    | "failed"
    | "expired"
    | "needs_refund"
    | "not_found";
  order_id?: string;
  email?: string;
  tickets_count?: number;
  total_amount?: number;
  tickets?: TicketSummary[];
}

interface PaymentStatusViewProps {
  initialData: PaymentStatusData;
}

export function PaymentStatusView({ initialData }: PaymentStatusViewProps) {
  const [data, setData] = useState<PaymentStatusData>(initialData);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (data.status !== "pending") {
      clearPendingOrderId();
    }
    if (data.status === "paid") {
      try {
        sessionStorage.removeItem("cmc_register_draft_v2");
      } catch {
        // Ignore
      }
    }
  }, [data.status]);

  useEffect(() => {
    if (data.status !== "pending" || !data.order_id || timedOut) return;

    let active = true;
    const startedAt = Date.now();
    const maxWaitMs = 120_000; // 2 minutes

    const checkNow = async () => {
      if (!active) return;
      if (Date.now() - startedAt >= maxWaitMs) {
        setTimedOut(true);
        return;
      }

      try {
        const res = await fetch(
          `/api/payment/status?order_id=${encodeURIComponent(data.order_id!)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const json = (await res.json()) as PaymentStatusData;
        if (!active) return;
        setData(json);
      } catch {
        // Retry on next tick
      }
    };

    const timer = setInterval(checkNow, 3000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") checkNow();
    };
    const onFocus = () => checkNow();
    const onPageShow = () => checkNow();
    const onOnline = () => checkNow();

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("online", onOnline);

    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("online", onOnline);
    };
  }, [data.status, data.order_id, timedOut]);

  if (data.status === "paid") {
    const tickets = data.tickets ?? [];
    const count = data.tickets_count ?? tickets.length;
    const total = data.total_amount ?? 0;

    return (
      <div className="rounded-3xl border border-emerald-700/20 bg-surface p-6 sm:p-10 shadow-md text-center">
        <div className="flex flex-col items-center">
          <svg
            viewBox="0 0 52 52"
            className="h-20 w-20 text-emerald-700"
            aria-hidden="true"
          >
            <circle
              cx="26"
              cy="26"
              r="24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="tick-circle"
            />
            <path
              fill="none"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 27l7 7 15-15"
              className="tick-check"
            />
          </svg>

          <h1 className="mt-5 font-display text-3xl text-espresso sm:text-4xl">
            Payment confirmed
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-roast">
            Your invite has been sent to your email, venue will be shared on
            WhatsApp.
          </p>
        </div>

        <div className="mx-auto mt-7 max-w-md rounded-2xl border border-border-warm bg-espresso p-5 text-left text-background shadow-sm">
          <div className="flex items-center justify-between border-b border-white/15 pb-3 text-xs uppercase tracking-wider text-kinford-yellow">
            <span className="flex items-center gap-1.5">
              <Ticket className="h-3.5 w-3.5 text-kinford-yellow" aria-hidden="true" />
              <span>
                {count} {count === 1 ? "Ticket" : "Tickets"}
              </span>
            </span>
            <span className="font-mono font-bold text-white">
              Total Paid: ₹{total}
            </span>
          </div>

          <ul className="mt-3 divide-y divide-white/10">
            {tickets.map((t, i) => (
              <li
                key={t.ticket_id ?? i}
                className="flex items-center justify-between gap-4 py-2.5 text-sm"
              >
                <span className="font-medium text-white">{t.full_name}</span>
                <span className="font-mono font-bold text-kinford-yellow">
                  {t.ticket_id || "FRT-0001"}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-full bg-kinford-red px-6 py-2.5 text-sm font-semibold text-white hover:bg-kinford-red-dark"
          >
            Back to Event Page
          </Link>
          <a
            href={EVENT_CONFIG.WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-border-warm px-6 py-2.5 text-sm font-semibold text-espresso hover:bg-surface-muted"
          >
            <MessageCircle className="h-4 w-4 text-kinford-red" aria-hidden="true" />
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      </div>
    );
  }

  if (data.status === "needs_refund") {
    return (
      <div className="rounded-3xl border border-orange-300 bg-surface p-8 sm:p-10 text-center shadow-sm">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-orange-700 border border-orange-200">
          <XCircle className="h-9 w-9" aria-hidden="true" />
        </span>
        <h1 className="mt-5 font-display text-3xl text-espresso">
          Seats filled before payment completed
        </h1>
        <p className="mt-3 max-w-md mx-auto text-sm leading-relaxed text-roast">
          We received your payment, but all {EVENT_CONFIG.MAX_SEATS} seats were
          taken while checkout was completing. Your booking has been flagged for
          a full refund. Please message us on WhatsApp so we can process it right
          away.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a
            href={EVENT_CONFIG.WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-espresso px-6 py-3 text-sm font-semibold text-white hover:bg-espresso-light"
          >
            <MessageCircle className="h-4 w-4 text-amber-bright" aria-hidden="true" />
            <span>WhatsApp us for refund</span>
          </a>
        </div>
      </div>
    );
  }

  if (data.status === "pending" && !timedOut) {
    return (
      <div className="rounded-3xl border border-kinford-yellow bg-surface p-8 sm:p-10 text-center shadow-sm">
        <Loader2
          className="mx-auto h-12 w-12 animate-spin text-kinford-red"
          aria-hidden="true"
        />
        <h1 className="mt-5 font-display text-3xl text-espresso">
          Checking your payment...
        </h1>
        <p className="mt-3 max-w-md mx-auto text-sm font-medium leading-relaxed text-espresso">
          After paying in your UPI app, tap Back or switch to this browser. Your
          confirmation appears automatically, and the invite is also emailed to
          you.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-kinford-red/30 bg-surface p-8 sm:p-10 text-center shadow-sm">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-kinford-red border border-red-200">
        <XCircle className="h-9 w-9" aria-hidden="true" />
      </span>
      <h1 className="mt-5 font-display text-3xl text-espresso">
        Payment not received. Your seat is not confirmed.
      </h1>
      <p className="mt-3 max-w-md mx-auto text-sm leading-relaxed text-roast">
        If money was deducted from your account, your bank usually returns it
        within a few working days. You can try again below, or message us on
        WhatsApp.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/register"
          className="inline-flex items-center gap-2 rounded-full bg-kinford-red px-6 py-3 text-sm font-semibold text-white hover:bg-kinford-red-dark"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Try again</span>
        </Link>
        <a
          href={EVENT_CONFIG.WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-border-warm bg-surface px-6 py-3 text-sm font-semibold text-espresso hover:bg-surface-muted"
        >
          <MessageCircle className="h-4 w-4 text-kinford-red" aria-hidden="true" />
          <span>WhatsApp us</span>
        </a>
      </div>
    </div>
  );
}
