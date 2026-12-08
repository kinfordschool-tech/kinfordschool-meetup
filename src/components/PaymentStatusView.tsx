"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  Loader2,
  MapPin,
  MessageCircle,
  RotateCcw,
  Ticket,
  XCircle,
} from "lucide-react";
import { EVENT_CONFIG } from "@/lib/config";

export interface PaymentStatusData {
  status: "pending" | "paid" | "failed" | "expired" | "not_found";
  order_id?: string;
  full_name?: string;
  email?: string;
  ticket_id?: string | null;
  amount?: number;
  price_tier?: "early_bird" | "regular";
}

interface PaymentStatusViewProps {
  initialData: PaymentStatusData;
}

export function PaymentStatusView({ initialData }: PaymentStatusViewProps) {
  const [data, setData] = useState<PaymentStatusData>(initialData);
  const [timedOut, setTimedOut] = useState(false);

  // Clear saved form draft once payment is confirmed
  useEffect(() => {
    if (data.status === "paid") {
      try {
        sessionStorage.removeItem("cmc_register_draft");
      } catch {
        // Ignore
      }
    }
  }, [data.status]);

  // Poll every 3 seconds for up to 60 seconds while pending
  useEffect(() => {
    if (data.status !== "pending" || !data.order_id || timedOut) return;

    let active = true;
    const startedAt = Date.now();
    const maxWaitMs = 60_000;

    const timer = setInterval(async () => {
      if (!active) return;
      if (Date.now() - startedAt >= maxWaitMs) {
        setTimedOut(true);
        clearInterval(timer);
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
        if (json.status !== "pending") {
          clearInterval(timer);
        }
      } catch {
        // Retry on next tick
      }
    }, 3000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [data.status, data.order_id, timedOut]);

  if (data.status === "paid") {
    return (
      <div className="rounded-3xl border border-emerald-700/20 bg-surface p-6 sm:p-10 shadow-md">
        <div className="flex flex-col items-center text-center">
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
          <p className="mt-2 max-w-md text-sm leading-relaxed text-roast">
            Your ticket has been sent to{" "}
            <strong className="text-espresso">{data.email}</strong>. Check your
            inbox and spam folder.
          </p>
        </div>

        {/* Ticket Card */}
        <div className="mt-8 rounded-2xl border border-border-warm bg-espresso p-6 text-background shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-soft">
                {EVENT_CONFIG.ORGANISER_BYLINE}
              </p>
              <p className="mt-1 font-display text-2xl text-white">
                {EVENT_CONFIG.EVENT_NAME}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 px-3.5 py-2 text-right">
              <p className="text-[11px] uppercase tracking-wider text-amber-soft flex items-center justify-end gap-1">
                <Ticket className="h-3 w-3" aria-hidden="true" />
                <span>Ticket ID</span>
              </p>
              <p className="font-mono text-base font-bold text-white">
                {data.ticket_id || "KCM-0001"}
              </p>
            </div>
          </div>

          <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-background/70">Name</dt>
              <dd className="mt-0.5 font-semibold text-white">
                {data.full_name}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-background/70">Date</dt>
              <dd className="mt-0.5 font-semibold text-white flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-amber-bright" aria-hidden="true" />
                <span>{EVENT_CONFIG.DATE}</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-background/70">Time</dt>
              <dd className="mt-0.5 font-semibold text-white flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-amber-bright" aria-hidden="true" />
                <span>{EVENT_CONFIG.TIME}</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-background/70">Venue</dt>
              <dd className="mt-0.5 font-semibold text-amber-soft flex items-start gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-bright" aria-hidden="true" />
                <span>Venue details will be sent to your email and WhatsApp</span>
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-full bg-espresso px-6 py-2.5 text-sm font-semibold text-white hover:bg-espresso-light"
          >
            Back to Event Page
          </Link>
          <a
            href={EVENT_CONFIG.WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-border-warm px-6 py-2.5 text-sm font-semibold text-espresso hover:bg-surface-muted"
          >
            <MessageCircle className="h-4 w-4 text-amber-accent" aria-hidden="true" />
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      </div>
    );
  }

  if (data.status === "pending" && !timedOut) {
    return (
      <div className="rounded-3xl border border-amber-accent/25 bg-surface p-8 sm:p-10 text-center shadow-sm">
        <Loader2
          className="mx-auto h-12 w-12 animate-spin text-amber-accent"
          aria-hidden="true"
        />
        <h1 className="mt-5 font-display text-3xl text-espresso">
          Checking your payment...
        </h1>
        <p className="mt-2 max-w-md mx-auto text-sm leading-relaxed text-roast">
          Please wait a few seconds while we confirm your payment with the
          gateway. Do not close this tab.
        </p>
      </div>
    );
  }

  // Failed, expired, not found, or polling timed out
  return (
    <div className="rounded-3xl border border-amber-accent/30 bg-surface p-8 sm:p-10 text-center shadow-sm">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-700 border border-red-200">
        <XCircle className="h-9 w-9" aria-hidden="true" />
      </span>
      <h1 className="mt-5 font-display text-3xl text-espresso">
        Payment not received
      </h1>
      <p className="mt-3 max-w-md mx-auto text-sm leading-relaxed text-roast">
        Your seat is not confirmed yet. If money was deducted from your account,
        your bank usually returns it within a few working days. You can try
        again below, or message us on WhatsApp.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/register"
          className="inline-flex items-center gap-2 rounded-full bg-espresso px-6 py-3 text-sm font-semibold text-white hover:bg-espresso-light"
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
          <MessageCircle className="h-4 w-4 text-amber-accent" aria-hidden="true" />
          <span>WhatsApp us</span>
        </a>
      </div>
    </div>
  );
}
