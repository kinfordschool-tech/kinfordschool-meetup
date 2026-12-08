"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { clearPendingOrderId, getPendingOrderId } from "@/lib/pending-order";

export function PendingOrderWatcher() {
  const router = useRouter();

  useEffect(() => {
    let active = true;

    const checkPending = async () => {
      if (!active) return;
      const orderId = getPendingOrderId();
      if (!orderId) return;

      try {
        const res = await fetch(
          `/api/payment/status?order_id=${encodeURIComponent(orderId)}`,
          { cache: "no-store" }
        );
        if (!active) return;
        if (!res.ok) {
          if (res.status === 404) clearPendingOrderId();
          return;
        }
        const json = (await res.json()) as { status?: string };
        if (json.status === "paid" || json.status === "needs_refund") {
          clearPendingOrderId();
          router.replace(`/payment/status?order_id=${encodeURIComponent(orderId)}`);
        } else if (json.status === "pending") {
          router.replace(`/payment/status?order_id=${encodeURIComponent(orderId)}`);
        } else {
          clearPendingOrderId();
        }
      } catch {
        // Retry on next event
      }
    };

    checkPending();

    const onVisibility = () => {
      if (document.visibilityState === "visible") checkPending();
    };
    const onFocus = () => checkPending();
    const onPageShow = () => checkPending();
    const onOnline = () => checkPending();

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("online", onOnline);

    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("online", onOnline);
    };
  }, [router]);

  return null;
}
