import type { Metadata } from "next";
import { EVENT_CONFIG, getCurrentPrice } from "@/lib/config";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: `Refund policy for the ₹${getCurrentPrice()} INR ticket for ${EVENT_CONFIG.EVENT_NAME} (${EVENT_CONFIG.ORGANISER_BYLINE}).`,
};

export default function RefundsPage() {
  const price = getCurrentPrice();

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
          Applies to the ₹{price} INR ticket for {EVENT_CONFIG.EVENT_NAME} (
          {EVENT_CONFIG.DATE}).
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-espresso/90">
          <section className="rounded-2xl border border-border-warm bg-surface p-6 shadow-xs space-y-3">
            <h2 className="font-display text-xl text-espresso">
              1. Refund Window
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-roast">
              <li>
                <strong className="text-espresso">
                  48 hours or more before the event:
                </strong>{" "}
                You are eligible for a 100% full refund of the ₹{price} INR
                ticket price.
              </li>
              <li>
                <strong className="text-espresso">
                  Less than 48 hours before the event:
                </strong>{" "}
                No refunds are issued within 48 hours of the event start time (
                {EVENT_CONFIG.DATE}, {EVENT_CONFIG.TIME}), as venue and coffee
                arrangements are finalised in advance.
              </li>
              <li>
                <strong className="text-espresso">
                  If the organiser cancels:
                </strong>{" "}
                If {EVENT_CONFIG.ORGANISER} cancels the meetup, every paid
                attendee receives a 100% full refund automatically.
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-border-warm bg-surface p-6 shadow-xs space-y-3">
            <h2 className="font-display text-xl text-espresso">
              2. How to Request a Refund
            </h2>
            <p className="text-roast">
              To request a refund within the eligible window, send an email to{" "}
              <a
                href={`mailto:${EVENT_CONFIG.CONTACT_EMAIL}?subject=Refund%20Request%20-%20Coffee%20Meetup%20Calicut`}
                className="font-semibold text-espresso underline underline-offset-2"
              >
                {EVENT_CONFIG.CONTACT_EMAIL}
              </a>{" "}
              with your full name, registered phone number, and Ticket ID (e.g.
              KCM-0001).
            </p>
            <p className="text-roast">
              Approved refunds are initiated within 2 business days and credited
              to your original payment method within 5 to 7 business days. For
              urgent help, call or WhatsApp{" "}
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
