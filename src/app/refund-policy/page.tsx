import type { Metadata } from "next";
import { EVENT_CONFIG } from "@/config/event";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: `Refund Policy for ${EVENT_CONFIG.EVENT_NAME} (${EVENT_CONFIG.ORGANISER_BYLINE}).`,
};

export default function RefundPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-accent">
          {EVENT_CONFIG.ORGANISER_BYLINE}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-espresso sm:text-4xl">
          Refund &amp; Cancellation Policy
        </h1>
        <p className="mt-2 text-sm text-roast">Last updated: January 2026</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-espresso/90">
          <section className="rounded-2xl border border-border-warm bg-surface p-6 shadow-xs space-y-3">
            <h2 className="font-display text-xl font-bold text-espresso">
              Cancellation by Attendee
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-roast">
              <li>
                <strong className="text-espresso">48+ hours before the event:</strong>{" "}
                Full refund (100% of the ticket price) to your original payment method.
              </li>
              <li>
                <strong className="text-espresso">Within 48 hours of the event:</strong>{" "}
                No refund is available, as venue and coffee arrangements are finalised
                in advance.
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-border-warm bg-surface p-6 shadow-xs space-y-3">
            <h2 className="font-display text-xl font-bold text-espresso">
              Cancellation by Organisers
            </h2>
            <p className="text-roast">
              If {EVENT_CONFIG.EVENT_NAME} is cancelled by {EVENT_CONFIG.ORGANISER},
              every paid participant will receive a{" "}
              <strong className="text-espresso">100% full refund</strong>{" "}
              automatically.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-espresso">
              How to Request a Refund
            </h2>
            <p>
              Email{" "}
              <a
                href={`mailto:${EVENT_CONFIG.CONTACT_EMAIL}`}
                className="font-semibold underline underline-offset-2"
              >
                {EVENT_CONFIG.CONTACT_EMAIL}
              </a>{" "}
              or call{" "}
              <a
                href={`tel:${EVENT_CONFIG.CONTACT_PHONE_RAW}`}
                className="font-semibold underline underline-offset-2"
              >
                {EVENT_CONFIG.CONTACT_PHONE}
              </a>{" "}
              (or{" "}
              <a
                href={EVENT_CONFIG.WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline underline-offset-2"
              >
                message us on WhatsApp
              </a>
              ) with your Ticket ID or Order ID. Approved refunds are processed
              within 5 to 7 business days to the original payment source.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
