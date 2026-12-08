import type { Metadata } from "next";
import { EVENT_CONFIG } from "@/config/event";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: `Terms and Conditions for ${EVENT_CONFIG.EVENT_NAME} (${EVENT_CONFIG.ORGANISER_BYLINE}).`,
};

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-accent">
          {EVENT_CONFIG.ORGANISER_BYLINE}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-espresso sm:text-4xl">
          Terms &amp; Conditions
        </h1>
        <p className="mt-2 text-sm text-roast">Last updated: January 2026</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-espresso/90">
          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-espresso">
              1. Event Registration &amp; Capacity
            </h2>
            <p>
              {EVENT_CONFIG.EVENT_NAME} ({EVENT_CONFIG.ORGANISER_BYLINE}) is a
              single-session community meetup in Kozhikode (Calicut) strictly capped at{" "}
              {EVENT_CONFIG.MAX_SEATS} paid participants. A seat is confirmed only after
              payment is successfully completed via Cashfree Payments.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-espresso">
              2. Seat Holds
            </h2>
            <p>
              When you submit the registration form and initiate checkout, a temporary
              hold is placed on your seat for {EVENT_CONFIG.PENDING_HOLD_MINUTES}{" "}
              minutes. Unpaid holds expire automatically and are released back to the
              public seat pool.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-espresso">
              3. Code of Conduct
            </h2>
            <p>
              Participants are expected to treat fellow attendees, venue staff, and
              organisers with respect. We reserve the right to deny entry or ask a
              participant to leave if their behaviour disrupts the gathering.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-espresso">
              4. Changes &amp; Cancellations
            </h2>
            <p>
              {EVENT_CONFIG.ORGANISER} reserves the right to reschedule or update the
              venue within Kozhikode if unforeseen circumstances arise. Registered
              attendees will be notified promptly via email or phone.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
