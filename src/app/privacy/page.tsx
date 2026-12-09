import type { Metadata } from "next";
import { EVENT_CONFIG } from "@/config/event";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `Privacy Policy for ${EVENT_CONFIG.EVENT_NAME} (${EVENT_CONFIG.ORGANISER_BYLINE}).`,
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-widest text-kinford-red">
          {EVENT_CONFIG.ORGANISER_BYLINE}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-espresso sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-roast">Last updated: January 2026</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-espresso/90">
          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-espresso">
              1. Information We Collect
            </h2>
            <p>
              When you register for {EVENT_CONFIG.EVENT_NAME}, we collect your full
              name, 10-digit phone number, email address, age, occupation or college,
              and how you heard about the event.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-espresso">
              2. How We Use Your Data
            </h2>
            <p>
              Your details are used solely by {EVENT_CONFIG.ORGANISER} to manage event
              capacity, verify your payment, send venue or schedule updates, and check
              check-in at the venue. We never sell or rent your personal information.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-espresso">
              3. Payment Processing
            </h2>
            <p>
              All payments are processed securely by Cashfree Payments. We do not store
              your card, UPI, or banking credentials on our servers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-espresso">
              4. Data Deletion &amp; Contact
            </h2>
            <p>
              To request correction or deletion of your registration data, email us at{" "}
              <a
                href={`mailto:${EVENT_CONFIG.CONTACT_EMAIL}`}
                className="font-semibold underline underline-offset-2"
              >
                {EVENT_CONFIG.CONTACT_EMAIL}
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
