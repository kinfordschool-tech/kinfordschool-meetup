"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { load } from "@cashfreepayments/cashfree-js";
import { Loader2, AlertTriangle } from "lucide-react";
import { EVENT_CONFIG, REFERRAL_SOURCES, getCurrentPrice } from "@/lib/config";
import { registrationSchema, type SeatAvailability } from "@/lib/validation";
import { useToast } from "@/components/ToastProvider";

interface RegistrationFormProps {
  initialSeats: SeatAvailability;
  cashfreeMode: "sandbox" | "production";
}

type FieldName =
  | "full_name"
  | "phone"
  | "email"
  | "age"
  | "occupation"
  | "source";

type FieldErrors = Partial<Record<FieldName, string>>;
type TouchedFields = Partial<Record<FieldName, boolean>>;

const DRAFT_KEY = "cmc_register_draft";

export function RegistrationForm({
  initialSeats,
  cashfreeMode,
}: RegistrationFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  const [values, setValues] = useState({
    full_name: "",
    phone: "",
    email: "",
    age: "",
    occupation: "",
    source: "",
  });

  const [touched, setTouched] = useState<TouchedFields>({});
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  // Restore draft values if returning from a failed payment attempt
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          setValues((prev) => ({
            full_name: String(parsed.full_name ?? prev.full_name),
            phone: String(parsed.phone ?? prev.phone),
            email: String(parsed.email ?? prev.email),
            age: String(parsed.age ?? prev.age),
            occupation: String(parsed.occupation ?? prev.occupation),
            source: String(parsed.source ?? prev.source),
          }));
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const price = getCurrentPrice();
  const isSoldOut = initialSeats.isSoldOut;

  function validateField(name: FieldName, nextValues: typeof values) {
    const parsed = registrationSchema.safeParse(nextValues);
    if (parsed.success) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
      return;
    }
    const issue = parsed.error.issues.find((i) => i.path[0] === name);
    setErrors((prev) => {
      const copy = { ...prev };
      if (issue) {
        copy[name] = issue.message;
      } else {
        delete copy[name];
      }
      return copy;
    });
  }

  function handleBlur(name: FieldName) {
    setTouched((prev) => ({ ...prev, [name]: true }));
    validateField(name, values);
  }

  function handleChange(name: FieldName, value: string) {
    const next = { ...values, [name]: value };
    setValues(next);
    if (errors[name]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  }

  function visibleError(name: FieldName): string | undefined {
    if (!touched[name] && !submitted) return undefined;
    return errors[name];
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSoldOut || submitting) return;

    setSubmitted(true);
    const parsed = registrationSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "") as FieldName;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);

      const firstKey = Object.keys(nextErrors)[0];
      if (firstKey && formRef.current) {
        const el = formRef.current.querySelector<HTMLElement>(
          `[name="${CSS.escape(firstKey)}"]`
        );
        el?.focus();
      }
      toast({
        variant: "error",
        title: "Please check the form",
        description: "Fix the highlighted fields before continuing.",
      });
      return;
    }

    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(values));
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

      const cashfree = await load({ mode: cashfreeMode });
      const result = await cashfree.checkout({
        paymentSessionId: data.payment_session_id,
        redirectTarget: "_modal",
      });

      if (result?.error || result?.paymentDetails || result?.redirect) {
        router.push(`/payment/status?order_id=${encodeURIComponent(data.order_id)}`);
        return;
      }

      router.push(`/payment/status?order_id=${encodeURIComponent(data.order_id)}`);
    } catch {
      toast({
        variant: "error",
        title: "Network error",
        description: "Unable to reach the payment server. Please try again.",
      });
      setSubmitting(false);
    }
  }

  if (isSoldOut) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50/70 p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-700">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-display text-2xl text-espresso">
          All {EVENT_CONFIG.MAX_SEATS} Seats Are Sold Out
        </h2>
        <p className="mt-2 text-sm text-roast max-w-md mx-auto">
          Registration for {EVENT_CONFIG.EVENT_NAME} ({EVENT_CONFIG.ORGANISER_BYLINE})
          is now closed.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center rounded-full bg-espresso px-6 py-2.5 text-sm font-semibold text-white hover:bg-espresso-light"
        >
          Back to Event Page
        </Link>
      </div>
    );
  }

  const inputBase =
    "mt-1.5 block w-full rounded-xl border border-border-warm bg-surface px-4 py-3 text-base text-espresso placeholder:text-roast/50 focus:border-amber-accent focus:outline-2 focus:outline-amber-accent/30 min-h-[48px]";

  const fullNameErr = visibleError("full_name");
  const phoneErr = visibleError("phone");
  const emailErr = visibleError("email");
  const ageErr = visibleError("age");
  const occupationErr = visibleError("occupation");
  const sourceErr = visibleError("source");

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby="register-form-heading"
      className="space-y-5"
    >
      <div>
        <label htmlFor="full_name" className="block text-sm font-semibold text-espresso">
          Full name <span className="text-red-700" aria-hidden="true">*</span>
        </label>
        <input
          id="full_name"
          name="full_name"
          type="text"
          required
          autoComplete="name"
          enterKeyHint="next"
          value={values.full_name}
          onChange={(e) => handleChange("full_name", e.target.value)}
          onBlur={() => handleBlur("full_name")}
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
            type="tel"
            inputMode="numeric"
            required
            autoComplete="tel-national"
            enterKeyHint="next"
            value={values.phone}
            onChange={(e) => handleChange("phone", e.target.value)}
            onBlur={() => handleBlur("phone")}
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
            type="text"
            inputMode="numeric"
            required
            enterKeyHint="next"
            value={values.age}
            onChange={(e) => handleChange("age", e.target.value)}
            onBlur={() => handleBlur("age")}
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
          type="email"
          required
          autoComplete="email"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
          value={values.email}
          onChange={(e) => handleChange("email", e.target.value)}
          onBlur={() => handleBlur("email")}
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
          type="text"
          required
          autoComplete="organization"
          enterKeyHint="next"
          value={values.occupation}
          onChange={(e) => handleChange("occupation", e.target.value)}
          onBlur={() => handleBlur("occupation")}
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
          required
          value={values.source}
          onChange={(e) => handleChange("source", e.target.value)}
          onBlur={() => handleBlur("source")}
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

      <button
        type="submit"
        disabled={submitting}
        className="flex w-full items-center justify-center gap-2.5 rounded-full bg-espresso px-6 py-4 text-base font-semibold text-background shadow-md transition-all hover:bg-espresso-light disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-accent"
      >
        {submitting ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            <span>Opening checkout…</span>
          </>
        ) : (
          <span>Pay ₹{price}</span>
        )}
      </button>
    </form>
  );
}
