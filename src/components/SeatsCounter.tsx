"use client";

import { useEffect, useState } from "react";
import { Users, Flame, AlertTriangle } from "lucide-react";
import { EVENT_CONFIG } from "@/config/event";
import type { SeatAvailability } from "@/lib/validation";

interface SeatsCounterProps {
  initialData?: SeatAvailability;
  variant?: "hero" | "banner";
}

export function SeatsCounter({
  initialData,
  variant = "hero",
}: SeatsCounterProps) {
  const [data, setData] = useState<SeatAvailability>(
    initialData ?? {
      maxSeats: EVENT_CONFIG.MAX_SEATS,
      paidCount: 0,
      pendingCount: 0,
      seatsLeft: EVENT_CONFIG.MAX_SEATS,
      isSoldOut: false,
    }
  );

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const res = await fetch("/api/seats", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as SeatAvailability;
        if (active && typeof json.seatsLeft === "number") {
          setData(json);
        }
      } catch {
        // Keep current count silently on transient network error
      }
    }
    refresh();
    const timer = setInterval(refresh, 30_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const filled = data.maxSeats - data.seatsLeft;
  const pct = Math.min(100, Math.max(0, Math.round((filled / data.maxSeats) * 100)));

  if (variant === "banner") {
    return (
      <div className="rounded-2xl border border-border-warm bg-surface p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-soft text-amber-accent">
              {data.isSoldOut ? (
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Users className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="text-sm font-medium text-roast">Live Seat Availability</p>
              <p className="font-display text-2xl font-bold text-espresso">
                {data.isSoldOut
                  ? "Sold out"
                  : `${data.seatsLeft} of ${data.maxSeats} seats left`}
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-semibold uppercase tracking-wider rounded-full bg-surface-muted px-3 py-1.5 text-roast">
            {data.paidCount} confirmed · {data.pendingCount} held
          </span>
        </div>
        <div
          className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-surface-muted"
          role="progressbar"
          aria-valuenow={filled}
          aria-valuemin={0}
          aria-valuemax={data.maxSeats}
          aria-label="Seats filled"
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              data.isSoldOut ? "bg-red-700" : "bg-amber-bright"
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col gap-2 rounded-2xl border border-border-warm bg-surface/90 px-4 py-3 shadow-sm backdrop-blur-sm">
      <div className="flex items-center gap-2.5 text-sm font-semibold text-espresso">
        {data.isSoldOut ? (
          <>
            <AlertTriangle className="h-4 w-4 text-red-700" aria-hidden="true" />
            <span className="text-red-800">Sold out — all {data.maxSeats} seats taken</span>
          </>
        ) : (
          <>
            <Flame className="h-4 w-4 text-amber-bright" aria-hidden="true" />
            <span>
              <span className="font-mono font-bold text-amber-accent">
                {data.seatsLeft}
              </span>{" "}
              of {data.maxSeats} seats left
            </span>
          </>
        )}
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            data.isSoldOut ? "bg-red-700" : "bg-amber-bright"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
