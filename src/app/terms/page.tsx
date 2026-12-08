import type { Metadata } from "next";
import { EVENT_CONFIG, getCurrentPrice } from "@/lib/config";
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
        <h1 className="mt-2 font-display text-3xl text-espresso sm:text-4xl">
          Terms &amp; Conditions
        </h1>
        <p className="mt-2 text-sm text-roast">
          {EVENT_CONFIG.EVENT_NAME} · {EVENT_CONFIG.DATE}, {EVENT_CONFIG.TIME}
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-espresso/90">
          <section className="space-y-2">
            <h2 className="font-display text-xl text-espresso">
              1. Event Details &amp; Registration
            </h2>
            <p>
              {EVENT_CONFIG.EVENT_NAME} is {EVENT_CONFIG.ORGANISER_BYLINE}. The
              event takes place on {EVENT_CONFIG.DATE} from {EVENT_CONFIG.TIME}{" "}
              in Calicut, Kerala, and is capped at {EVENT_CONFIG.MAX_SEATS} paid
              seats. Ticket price is ₹{getCurrentPrice()} INR. A seat is
              confirmed only after successful payment.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl text-espresso">
              2. Entry Rules &amp; Conduct
            </h2>
            <p>
              Entry is by valid Ticket ID (sent via email after payment). One
              ticket admits one registered participant (aged 16 or above).
              Participants must treat fellow attendees, venue staff, and
              organisers with respect; {EVENT_CONFIG.ORGANISER} reserves the
              right to deny entry or ask anyone to leave for disruptive
              behaviour.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl text-espresso">
              3. Rescheduling or Cancellation by Organiser
            </h2>
            <p>
              {EVENT_CONFIG.ORGANISER} may reschedule or cancel the event due to
              unforeseen circumstances. If we cancel the event, every paid
              participant will receive a 100% full refund. If we reschedule and
              you cannot attend the new date, you may request a full refund by
              emailing{" "}
              <a
                href={`mailto:${EVENT_CONFIG.CONTACT_EMAIL}`}
                className="font-semibold underline underline-offset-2"
              >
                {EVENT_CONFIG.CONTACT_EMAIL}
              </a>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl text-espresso">
              4. Contact
            </h2>
            <p>
              {EVENT_CONFIG.ORGANISER_ADDRESS} ·{" "}
              <a
                href={`mailto:${EVENT_CONFIG.CONTACT_EMAIL}`}
                className="font-semibold underline underline-offset-2"
              >
                {EVENT_CONFIG.CONTACT_EMAIL}
              </a>{" "}
              ·{" "}
              <a
                href={`tel:${EVENT_CONFIG.CONTACT_PHONE_RAW}`}
                className="font-semibold underline underline-offset-2"
              >
                {EVENT_CONFIG.CONTACT_PHONE}
              </a>
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
