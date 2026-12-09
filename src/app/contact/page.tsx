import type { Metadata } from "next";
import { Mail, MapPin, Phone, Clock, MessageCircle } from "lucide-react";
import { EVENT_CONFIG } from "@/lib/config";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Contact",
  description: `Contact ${EVENT_CONFIG.ORGANISER} regarding ${EVENT_CONFIG.EVENT_NAME}.`,
};

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-widest text-kinford-red">
          {EVENT_CONFIG.ORGANISER_BYLINE}
        </p>
        <h1 className="mt-2 font-display text-3xl text-ink sm:text-4xl">
          Contact Us
        </h1>
        <p className="mt-3 text-base text-muted">
          Questions about {EVENT_CONFIG.EVENT_NAME} or your ticket? Reach out to{" "}
          {EVENT_CONFIG.ORGANISER} directly.
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
            <Mail className="h-6 w-6 text-kinford-red" aria-hidden="true" />
            <h2 className="mt-4 font-display text-lg text-ink">Email</h2>
            <p className="mt-1 text-sm text-muted">We reply within 24 hours.</p>
            <a
              href={`mailto:${EVENT_CONFIG.CONTACT_EMAIL}`}
              className="mt-3 inline-block text-sm font-semibold text-ink underline underline-offset-4 hover:text-kinford-red"
            >
              {EVENT_CONFIG.CONTACT_EMAIL}
            </a>
          </div>

          <div className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
            <Phone className="h-6 w-6 text-kinford-red" aria-hidden="true" />
            <h2 className="mt-4 font-display text-lg text-ink">
              Phone &amp; WhatsApp
            </h2>
            <p className="mt-1 text-sm text-muted">
              Mon to Sat, 10:00 AM to 6:00 PM IST
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <a
                href={`tel:${EVENT_CONFIG.CONTACT_PHONE_RAW}`}
                className="inline-block font-mono text-sm font-semibold text-ink underline underline-offset-4 hover:text-kinford-red"
              >
                {EVENT_CONFIG.CONTACT_PHONE}
              </a>
              <a
                href={EVENT_CONFIG.WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-kinford-red hover:underline underline-offset-4"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="sm:col-span-2 rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
            <MapPin className="h-6 w-6 text-kinford-red" aria-hidden="true" />
            <h2 className="mt-4 font-display text-lg text-ink">
              Organiser Address
            </h2>
            <p className="mt-1 text-sm text-muted">
              {EVENT_CONFIG.ORGANISER_ADDRESS}
            </p>
            <p className="mt-3 flex items-center gap-2 text-xs text-muted">
              <Clock className="h-3.5 w-3.5 text-kinford-red" aria-hidden="true" />
              <span>
                Event Date: {EVENT_CONFIG.DATE} ({EVENT_CONFIG.TIME}) ·{" "}
                {EVENT_CONFIG.VENUE_LINE}
              </span>
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
