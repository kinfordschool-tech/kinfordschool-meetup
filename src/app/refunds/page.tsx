import type { Metadata } from "next";
import { EVENT_CONFIG } from "@/lib/config";
import { getTicketPricing } from "@/lib/settings";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: `Refund policy for ${EVENT_CONFIG.EVENT_NAME} (${EVENT_CONFIG.ORGANISER_BYLINE}).`,
};

export default async function RefundsPage() {
  const pricing = await getTicketPricing();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-accent">
          {EVENT_CONFIG.ORGANISER_BYLINE}
        </p>
        <h1 className="mt-2 font-display text-3xl text-espresso sm:text-4xl">
          Refund Policy
        </h1>
        <p className="mt-2 text-sm text-roast">
          Applies to the ₹{pricing.price} INR ticket for {EVENT_CONFIG.EVENT_NAME} (
          {EVENT_CONFIG.DATE}).
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-espresso/90">
          <section className="rounded-2xl border border-border-warm bg-surface p-6 shadow-xs space-y-3">
            <h2 className="font-display text-xl text-espresso">
              1. No Refund on Attendee Cancellation
            </h2>
            <p className="text-roast">
              There is <strong className="text-espresso">no refund</strong> for
              cancellations by attendees, regardless of when the cancellation is
              requested. Venue and refreshment arrangements are locked based on
              the 30-seat headcount.
            </p>
          </section>

          <section className="rounded-2xl border border-border-warm bg-surface p-6 shadow-xs space-y-3">
            <h2 className="font-display text-xl text-espresso">
              2. Organiser Cancellation
            </h2>
            <p className="text-roast">
              A <strong className="text-espresso">100% full refund</strong> is
              given only if {EVENT_CONFIG.ORGANISER} cancels the program.
              Approved refunds are initiated within 2 business days and credited
              to your original payment method within 5 to 7 business days.
            </p>
          </section>

          <section className="rounded-2xl border border-border-warm bg-surface p-6 shadow-xs space-y-3">
            <h2 className="font-display text-xl text-espresso">
              3. Refund Inquiries
            </h2>
            <p className="text-roast">
              If the program is cancelled or rescheduled by the organiser, email{" "}
              <a
                href={`mailto:${EVENT_CONFIG.CONTACT_EMAIL}?subject=Refund%20Inquiry%20-%20Coffee%20Meetup%20Calicut`}
                className="font-semibold text-espresso underline underline-offset-2"
              >
                {EVENT_CONFIG.CONTACT_EMAIL}
              </a>{" "}
              with your full name, registered phone number, and Ticket ID, or
              call/WhatsApp{" "}
              <a
                href={`tel:${EVENT_CONFIG.CONTACT_PHONE_RAW}`}
                className="font-semibold text-espresso underline underline-offset-2"
              >
                {EVENT_CONFIG.CONTACT_PHONE}
              </a>
              .
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
