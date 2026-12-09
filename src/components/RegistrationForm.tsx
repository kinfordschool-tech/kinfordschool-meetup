"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { load } from "@cashfreepayments/cashfree-js";
import { Loader2, AlertTriangle, Users } from "lucide-react";
import { REFERRAL_SOURCES } from "@/lib/config";
import { registrationSchema } from "@/lib/validation";
import {
  clearPendingOrderId,
  getPendingOrderId,
  savePendingOrderId,
} from "@/lib/pending-order";
import { useToast } from "@/components/ToastProvider";

interface RegistrationFormProps {
  isSoldOut: boolean;
  maxTickets: number;
  ticketPrice: number;
  cashfreeMode: "sandbox" | "production";
}

interface GuestDraft {
  full_name: string;
  age: string;
  occupation: string;
  phone: string;
  email: string;
}

const emptyGuest = (): GuestDraft => ({
  full_name: "",
  age: "",
  occupation: "",
  phone: "",
  email: "",
});

const DRAFT_KEY = "cmc_register_draft_v2";
const UPI_NOTE =
  "After paying in your UPI app, tap Back or switch to this browser. Your confirmation appears automatically, and the invite is also emailed to you.";

export function RegistrationForm({
  isSoldOut,
  maxTickets,
  ticketPrice,
  cashfreeMode,
}: RegistrationFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [failedBanner, setFailedBanner] = useState<string | null>(null);

  const [ticketsCount, setTicketsCount] = useState(1);
  const [booker, setBooker] = useState({
    full_name: "",
    phone: "",
    email: "",
    age: "",
    occupation: "",
    source: "",
  });
  const [guests, setGuests] = useState<GuestDraft[]>([]);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const checkOrderStatus = useCallback(
    async (orderId: string): Promise<string | null> => {
      try {
        const res = await fetch(
          `/api/payment/status?order_id=${encodeURIComponent(orderId)}`,
          { cache: "no-store" }
        );
        if (res.status === 404) return "not_found";
        if (!res.ok) return null;
        const json = (await res.json()) as { status?: string };
        return json.status ?? null;
      } catch {
        return null;
      }
    },
    []
  );

  const startOrderMonitoring = useCallback(
    (orderId: string) => {
      cleanupRef.current?.();
      let stopped = false;
      const startedAt = Date.now();
      const maxWaitMs = 120_000; // 2 minutes

      const stop = () => {
        if (stopped) return;
        stopped = true;
        clearInterval(interval);
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("focus", onFocus);
        window.removeEventListener("pageshow", onPageShow);
        window.removeEventListener("online", onOnline);
      };

      const checkNow = async () => {
        if (stopped) return;
        if (Date.now() - startedAt >= maxWaitMs) {
          stop();
          router.replace(`/payment/status?order_id=${encodeURIComponent(orderId)}`);
          return;
        }

        const status = await checkOrderStatus(orderId);
        if (stopped || !status) return;

        if (status === "paid" || status === "needs_refund") {
          stop();
          clearPendingOrderId();
          router.replace(`/payment/status?order_id=${encodeURIComponent(orderId)}`);
          return;
        }

        if (status === "failed" || status === "expired" || status === "not_found") {
          stop();
          clearPendingOrderId();
          try {
            window.history.replaceState(null, "", "/register");
          } catch {
            // Ignore
          }
          setPendingOrderId(null);
          setSubmitting(false);
          setFailedBanner("Payment not completed, try again");
          toast({
            variant: "error",
            title: "Payment not completed, try again",
          });
        }
      };

      const onVisibility = () => {
        if (document.visibilityState === "visible") checkNow();
      };
      const onFocus = () => checkNow();
      const onPageShow = () => checkNow();
      const onOnline = () => checkNow();

      const interval = setInterval(checkNow, 3000);
      document.addEventListener("visibilitychange", onVisibility);
      window.addEventListener("focus", onFocus);
      window.addEventListener("pageshow", onPageShow);
      window.addEventListener("online", onOnline);

      checkNow();
      cleanupRef.current = stop;
      return { stop, isStopped: () => stopped };
    },
    [checkOrderStatus, router, toast]
  );

  // Recover any pending order on initial load / Android Chrome tab reset
  useEffect(() => {
    const existing = getPendingOrderId();
    if (existing) {
      setPendingOrderId(existing);
      startOrderMonitoring(existing);
    }
    return () => {
      cleanupRef.current?.();
    };
  }, [startOrderMonitoring]);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          const count = Math.min(
            Math.max(1, Number(parsed.tickets_count) || 1),
            Math.max(1, maxTickets)
          );
          setTicketsCount(count);
          setBooker({
            full_name: String(parsed.full_name ?? ""),
            phone: String(parsed.phone ?? ""),
            email: String(parsed.email ?? ""),
            age: String(parsed.age ?? ""),
            occupation: String(parsed.occupation ?? ""),
            source: String(parsed.source ?? ""),
          });
          if (Array.isArray(parsed.guests)) {
            setGuests(
              parsed.guests.slice(0, count - 1).map((g: Partial<GuestDraft>) => ({
                full_name: String(g.full_name ?? ""),
                age: String(g.age ?? ""),
                occupation: String(g.occupation ?? ""),
                phone: String(g.phone ?? ""),
                email: String(g.email ?? ""),
              }))
            );
          }
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [maxTickets]);

  function handleTicketsCountChange(nextCount: number) {
    setTicketsCount(nextCount);
    const neededExtra = Math.max(0, nextCount - 1);
    setGuests((prev) => {
      if (prev.length === neededExtra) return prev;
      if (prev.length > neededExtra) return prev.slice(0, neededExtra);
      return [
        ...prev,
        ...Array.from({ length: neededExtra - prev.length }, emptyGuest),
      ];
    });
  }

  function buildPayload(
    nextBooker = booker,
    nextGuests = guests,
    nextCount = ticketsCount
  ) {
    return {
      ...nextBooker,
      tickets_count: nextCount,
      guests: nextGuests.slice(0, Math.max(0, nextCount - 1)),
    };
  }

  function runFieldValidation(
    key: string,
    payload: ReturnType<typeof buildPayload>
  ) {
    const parsed = registrationSchema.safeParse(payload);
    if (parsed.success) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
      return;
    }

    const issue = parsed.error.issues.find(
      (i) => i.path.join(".") === key
    );
    setErrors((prev) => {
      const copy = { ...prev };
      if (issue) {
        copy[key] = issue.message;
      } else {
        delete copy[key];
      }
      return copy;
    });
  }

  function handleBookerChange(
    name: keyof typeof booker,
    value: string
  ) {
    const next = { ...booker, [name]: value };
    setBooker(next);
    if (errors[name]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  }

  function handleBookerBlur(name: keyof typeof booker) {
    setTouched((prev) => ({ ...prev, [name]: true }));
    runFieldValidation(name, buildPayload());
  }

  function handleGuestChange(
    index: number,
    field: keyof GuestDraft,
    value: string
  ) {
    const key = `guests.${index}.${field}`;
    const nextGuests = guests.map((g, idx) =>
      idx === index ? { ...g, [field]: value } : g
    );
    setGuests(nextGuests);
    if (errors[key]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  }

  function handleGuestBlur(index: number, field: keyof GuestDraft) {
    const key = `guests.${index}.${field}`;
    setTouched((prev) => ({ ...prev, [key]: true }));
    runFieldValidation(key, buildPayload());
  }

  function visibleError(key: string): string | undefined {
    if (!touched[key] && !submitted) return undefined;
    return errors[key];
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSoldOut || submitting) return;

    setFailedBanner(null);
    setSubmitted(true);
    const payload = buildPayload();
    const parsed = registrationSchema.safeParse(payload);

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);

      const firstKey = Object.keys(nextErrors)[0];
      if (firstKey && formRef.current) {
        const el = formRef.current.querySelector<HTMLElement>(
          `[data-field="${CSS.escape(firstKey)}"]`
        );
        el?.focus();
      }
      toast({
        variant: "error",
        title: "Please check the form",
        description: "Fill in all required details before continuing.",
      });
      return;
    }

    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = await res.json();
      if (!res.ok) {
        toast({
          variant: "error",
          title: res.status === 409 ? "Could not reserve seat" : "Registration failed",
          description: data?.error || "Could not start checkout. Please try again.",
        });
        setSubmitting(false);
        return;
      }

      const orderId: string = data.order_id;
      savePendingOrderId(orderId);
      setPendingOrderId(orderId);
      try {
        window.history.replaceState(
          null,
          "",
          `/register?order=${encodeURIComponent(orderId)}`
        );
      } catch {
        // Ignore history errors
      }

      const monitor = startOrderMonitoring(orderId);

      const cashfree = await load({ mode: cashfreeMode });
      const result = await cashfree.checkout({
        paymentSessionId: data.payment_session_id,
        redirectTarget: "_modal",
      });

      if (monitor.isStopped()) return;

      const latestStatus = await checkOrderStatus(orderId);
      if (latestStatus === "paid" || latestStatus === "needs_refund") {
        monitor.stop();
        clearPendingOrderId();
        router.replace(`/payment/status?order_id=${encodeURIComponent(orderId)}`);
        return;
      }

      if (latestStatus === "failed" || latestStatus === "expired") {
        monitor.stop();
        clearPendingOrderId();
        try {
          window.history.replaceState(null, "", "/register");
        } catch {
          // Ignore
        }
        setPendingOrderId(null);
        setSubmitting(false);
        setFailedBanner("Payment not completed, try again");
        toast({
          variant: "error",
          title: "Payment not completed, try again",
        });
        return;
      }

      if (result?.paymentDetails || result?.redirect) {
        monitor.stop();
        router.replace(`/payment/status?order_id=${encodeURIComponent(orderId)}`);
      }
    } catch {
      cleanupRef.current?.();
      toast({
        variant: "error",
        title: "Network error",
        description: "Unable to reach the payment server. Please try again.",
      });
      setSubmitting(false);
    }
  }

  if (pendingOrderId) {
    return (
      <div className="py-10 text-center space-y-4">
        <Loader2
          className="mx-auto h-12 w-12 animate-spin text-kinford-red"
          aria-hidden="true"
        />
        <h2 className="font-display text-2xl text-espresso">
          Checking your payment...
        </h2>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-roast">
          {UPI_NOTE}
        </p>
      </div>
    );
  }

  const inputBase =
    "mt-1.5 block w-full rounded-xl border border-border-warm bg-surface px-4 py-3 text-base text-espresso placeholder:text-roast/50 focus:border-kinford-red focus:outline-2 focus:outline-kinford-red/25 min-h-[48px]";

  const totalAmount = ticketPrice * ticketsCount;
  const fullNameErr = visibleError("full_name");
  const phoneErr = visibleError("phone");
  const emailErr = visibleError("email");
  const ageErr = visibleError("age");
  const occupationErr = visibleError("occupation");
  const sourceErr = visibleError("source");

  const ticketOptions = Array.from(
    { length: Math.max(1, maxTickets) },
    (_, i) => i + 1
  );

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby="register-form-heading"
      className="space-y-6"
    >
      {failedBanner ? (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-kinford-yellow bg-kinford-yellow-soft p-4 text-sm font-semibold text-espresso"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-kinford-red" aria-hidden="true" />
          <span>{failedBanner}</span>
        </div>
      ) : null}

      {isSoldOut ? (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50/80 p-4 text-sm font-semibold text-red-900"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
          <span>Registration closed, all seats are taken</span>
        </div>
      ) : null}

      {/* Ticket Quantity Selector */}
      <div className="rounded-2xl border border-border-warm bg-surface-muted/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-kinford-red" aria-hidden="true" />
            <div>
              <label
                htmlFor="tickets_count"
                className="block text-sm font-semibold text-espresso"
              >
                Number of tickets
              </label>
              <p className="text-xs text-roast">Book up to 5 seats in one order</p>
            </div>
          </div>

          <select
            id="tickets_count"
            name="tickets_count"
            disabled={isSoldOut}
            value={ticketsCount}
            onChange={(e) => handleTicketsCountChange(Number(e.target.value))}
            className="rounded-xl border border-border-warm bg-surface px-4 py-2.5 text-sm font-semibold text-espresso min-h-[44px]"
          >
            {ticketOptions.map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? "ticket" : "tickets"}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Booker Details (Ticket 1) */}
      <div className="space-y-5">
        {ticketsCount > 1 ? (
          <h2 className="font-display text-lg text-espresso border-b border-border-warm pb-2">
            Guest 1 (Booker)
          </h2>
        ) : null}

        <div>
          <label htmlFor="full_name" className="block text-sm font-semibold text-espresso">
            Full name <span className="text-red-700" aria-hidden="true">*</span>
          </label>
          <input
            id="full_name"
            name="full_name"
            data-field="full_name"
            type="text"
            required
            disabled={isSoldOut}
            autoComplete="name"
            enterKeyHint="next"
            value={booker.full_name}
            onChange={(e) => handleBookerChange("full_name", e.target.value)}
            onBlur={() => handleBookerBlur("full_name")}
            aria-invalid={Boolean(fullNameErr)}
            aria-describedby={fullNameErr ? "full_name-err" : undefined}
            placeholder="e.g. Fathima Nizar"
            className={`${inputBase} ${fullNameErr ? "border-red-700" : ""}`}
          />
          {fullNameErr ? (
            <p id="full_name-err" className="mt-1.5 text-xs font-medium text-red-700">
              {fullNameErr}
            </p>
          ) : null}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="phone" className="block text-sm font-semibold text-espresso">
              Phone (10-digit Indian) <span className="text-red-700" aria-hidden="true">*</span>
            </label>
            <input
              id="phone"
              name="phone"
              data-field="phone"
              type="tel"
              inputMode="numeric"
              required
              disabled={isSoldOut}
              autoComplete="tel-national"
              enterKeyHint="next"
              value={booker.phone}
              onChange={(e) => handleBookerChange("phone", e.target.value)}
              onBlur={() => handleBookerBlur("phone")}
              aria-invalid={Boolean(phoneErr)}
              aria-describedby={phoneErr ? "phone-err" : "phone-help"}
              placeholder="9876543210"
              className={`${inputBase} ${phoneErr ? "border-red-700" : ""}`}
            />
            <p id="phone-help" className="mt-1 text-xs text-roast">
              Used for event updates and your ticket.
            </p>
            {phoneErr ? (
              <p id="phone-err" className="mt-1 text-xs font-medium text-red-700">
                {phoneErr}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="age" className="block text-sm font-semibold text-espresso">
              Age <span className="text-red-700" aria-hidden="true">*</span>
            </label>
            <input
              id="age"
              name="age"
              data-field="age"
              type="text"
              inputMode="numeric"
              required
              disabled={isSoldOut}
              enterKeyHint="next"
              value={booker.age}
              onChange={(e) => handleBookerChange("age", e.target.value)}
              onBlur={() => handleBookerBlur("age")}
              aria-invalid={Boolean(ageErr)}
              aria-describedby={ageErr ? "age-err" : undefined}
              placeholder="24"
              className={`${inputBase} ${ageErr ? "border-red-700" : ""}`}
            />
            {ageErr ? (
              <p id="age-err" className="mt-1.5 text-xs font-medium text-red-700">
                {ageErr}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-semibold text-espresso">
            Email <span className="text-red-700" aria-hidden="true">*</span>
          </label>
          <input
            id="email"
            name="email"
            data-field="email"
            type="email"
            required
            disabled={isSoldOut}
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="next"
            value={booker.email}
            onChange={(e) => handleBookerChange("email", e.target.value)}
            onBlur={() => handleBookerBlur("email")}
            aria-invalid={Boolean(emailErr)}
            aria-describedby={emailErr ? "email-err" : undefined}
            placeholder="you@example.com"
            className={`${inputBase} ${emailErr ? "border-red-700" : ""}`}
          />
          {emailErr ? (
            <p id="email-err" className="mt-1.5 text-xs font-medium text-red-700">
              {emailErr}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="occupation" className="block text-sm font-semibold text-espresso">
            Occupation / College <span className="text-red-700" aria-hidden="true">*</span>
          </label>
          <input
            id="occupation"
            name="occupation"
            data-field="occupation"
            type="text"
            required
            disabled={isSoldOut}
            autoComplete="organization"
            enterKeyHint="next"
            value={booker.occupation}
            onChange={(e) => handleBookerChange("occupation", e.target.value)}
            onBlur={() => handleBookerBlur("occupation")}
            aria-invalid={Boolean(occupationErr)}
            aria-describedby={occupationErr ? "occupation-err" : undefined}
            placeholder="e.g. Software Engineer / NIT Calicut"
            className={`${inputBase} ${occupationErr ? "border-red-700" : ""}`}
          />
          {occupationErr ? (
            <p id="occupation-err" className="mt-1.5 text-xs font-medium text-red-700">
              {occupationErr}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="source" className="block text-sm font-semibold text-espresso">
            How did you hear about us? <span className="text-red-700" aria-hidden="true">*</span>
          </label>
          <select
            id="source"
            name="source"
            data-field="source"
            required
            disabled={isSoldOut}
            value={booker.source}
            onChange={(e) => handleBookerChange("source", e.target.value)}
            onBlur={() => handleBookerBlur("source")}
            aria-invalid={Boolean(sourceErr)}
            aria-describedby={sourceErr ? "source-err" : undefined}
            className={`${inputBase} ${sourceErr ? "border-red-700" : ""}`}
          >
            <option value="">Select an option</option>
            {REFERRAL_SOURCES.map((src) => (
              <option key={src} value={src}>
                {src}
              </option>
            ))}
          </select>
          {sourceErr ? (
            <p id="source-err" className="mt-1.5 text-xs font-medium text-red-700">
              {sourceErr}
            </p>
          ) : null}
        </div>
      </div>

      {/* Extra Guest Cards */}
      {guests.slice(0, Math.max(0, ticketsCount - 1)).map((guest, idx) => {
        const gNameErr = visibleError(`guests.${idx}.full_name`);
        const gAgeErr = visibleError(`guests.${idx}.age`);
        const gOccErr = visibleError(`guests.${idx}.occupation`);
        const gPhoneErr = visibleError(`guests.${idx}.phone`);
        const gEmailErr = visibleError(`guests.${idx}.email`);

        return (
          <div
            key={idx}
            className="rounded-2xl border border-border-warm bg-surface-muted/35 p-5 space-y-4"
          >
            <h2 className="font-display text-lg text-espresso">
              Guest {idx + 2}
            </h2>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor={`guest-${idx}-name`}
                  className="block text-sm font-semibold text-espresso"
                >
                  Full name <span className="text-red-700" aria-hidden="true">*</span>
                </label>
                <input
                  id={`guest-${idx}-name`}
                  data-field={`guests.${idx}.full_name`}
                  type="text"
                  required
                  disabled={isSoldOut}
                  value={guest.full_name}
                  onChange={(e) =>
                    handleGuestChange(idx, "full_name", e.target.value)
                  }
                  onBlur={() => handleGuestBlur(idx, "full_name")}
                  aria-invalid={Boolean(gNameErr)}
                  placeholder="Guest full name"
                  className={`${inputBase} ${gNameErr ? "border-red-700" : ""}`}
                />
                {gNameErr ? (
                  <p className="mt-1 text-xs font-medium text-red-700">
                    {gNameErr}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor={`guest-${idx}-age`}
                  className="block text-sm font-semibold text-espresso"
                >
                  Age <span className="text-red-700" aria-hidden="true">*</span>
                </label>
                <input
                  id={`guest-${idx}-age`}
                  data-field={`guests.${idx}.age`}
                  type="text"
                  inputMode="numeric"
                  required
                  disabled={isSoldOut}
                  value={guest.age}
                  onChange={(e) =>
                    handleGuestChange(idx, "age", e.target.value)
                  }
                  onBlur={() => handleGuestBlur(idx, "age")}
                  aria-invalid={Boolean(gAgeErr)}
                  placeholder="24"
                  className={`${inputBase} ${gAgeErr ? "border-red-700" : ""}`}
                />
                {gAgeErr ? (
                  <p className="mt-1 text-xs font-medium text-red-700">
                    {gAgeErr}
                  </p>
                ) : null}
              </div>
            </div>

            <div>
              <label
                htmlFor={`guest-${idx}-occupation`}
                className="block text-sm font-semibold text-espresso"
              >
                Occupation / College <span className="text-red-700" aria-hidden="true">*</span>
              </label>
              <input
                id={`guest-${idx}-occupation`}
                data-field={`guests.${idx}.occupation`}
                type="text"
                required
                disabled={isSoldOut}
                value={guest.occupation}
                onChange={(e) =>
                  handleGuestChange(idx, "occupation", e.target.value)
                }
                onBlur={() => handleGuestBlur(idx, "occupation")}
                aria-invalid={Boolean(gOccErr)}
                placeholder="e.g. Designer / Farook College"
                className={`${inputBase} ${gOccErr ? "border-red-700" : ""}`}
              />
              {gOccErr ? (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {gOccErr}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`guest-${idx}-phone`}
                  className="block text-sm font-semibold text-espresso"
                >
                  Phone <span className="text-xs font-normal text-roast">(optional)</span>
                </label>
                <input
                  id={`guest-${idx}-phone`}
                  data-field={`guests.${idx}.phone`}
                  type="tel"
                  inputMode="numeric"
                  disabled={isSoldOut}
                  value={guest.phone}
                  onChange={(e) =>
                    handleGuestChange(idx, "phone", e.target.value)
                  }
                  onBlur={() => handleGuestBlur(idx, "phone")}
                  aria-invalid={Boolean(gPhoneErr)}
                  placeholder="Uses booker's if blank"
                  className={`${inputBase} ${gPhoneErr ? "border-red-700" : ""}`}
                />
                {gPhoneErr ? (
                  <p className="mt-1 text-xs font-medium text-red-700">
                    {gPhoneErr}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor={`guest-${idx}-email`}
                  className="block text-sm font-semibold text-espresso"
                >
                  Email <span className="text-xs font-normal text-roast">(optional)</span>
                </label>
                <input
                  id={`guest-${idx}-email`}
                  data-field={`guests.${idx}.email`}
                  type="email"
                  disabled={isSoldOut}
                  value={guest.email}
                  onChange={(e) =>
                    handleGuestChange(idx, "email", e.target.value)
                  }
                  onBlur={() => handleGuestBlur(idx, "email")}
                  aria-invalid={Boolean(gEmailErr)}
                  placeholder="Uses booker's if blank"
                  className={`${inputBase} ${gEmailErr ? "border-red-700" : ""}`}
                />
                {gEmailErr ? (
                  <p className="mt-1 text-xs font-medium text-red-700">
                    {gEmailErr}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}

      <div className="space-y-3">
        <button
          type="submit"
          disabled={isSoldOut || submitting}
          className="flex w-full items-center justify-center gap-2.5 rounded-full bg-kinford-red px-6 py-4 text-base font-semibold text-white shadow-md transition-colors hover:bg-kinford-red-dark disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kinford-red"
        >
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              <span>Waiting for payment…</span>
            </>
          ) : isSoldOut ? (
            <span>Registration closed</span>
          ) : (
            <span>Pay ₹{totalAmount}</span>
          )}
        </button>

        {!isSoldOut ? (
          <p className="text-center text-xs leading-relaxed text-roast">
            {UPI_NOTE}
          </p>
        ) : null}
      </div>
    </form>
  );
}
