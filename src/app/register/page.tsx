import type { Metadata } from "next";
import { Calendar, Clock, MapPin, Tag } from "lucide-react";
import { EVENT_CONFIG } from "@/lib/config";
import { getTicketPricing } from "@/lib/settings";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { RegistrationForm } from "@/components/RegistrationForm";
import { getSeatAvailability } from "@/lib/seats";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Register",
  description: `Reserve your seat for ${EVENT_CONFIG.EVENT_NAME} (${EVENT_CONFIG.ORGANISER_BYLINE}).`,
};

export default async function RegisterPage() {
  const [seats, pricing] = await Promise.all([
    getSeatAvailability(),
    getTicketPricing(),
  ]);

  const cashfreeMode =
    process.env.CASHFREE_ENV === "production" ? "production" : "sandbox";
  const showDiscount =
    pricing.regularPrice !== null && pricing.regularPrice > pricing.price;
  const maxTickets = Math.min(5, Math.max(0, seats.seatsLeft));

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader showRegisterCta={false} />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left: Summary */}
          <aside className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-kinford-red">
                {EVENT_CONFIG.ORGANISER_BYLINE}
              </p>
              <h1
                id="register-form-heading"
                className="mt-2 font-display text-3xl text-ink sm:text-4xl"
              >
                Reserve your seat
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-body">
                Fill in your details and pay to lock your seat at the table.
              </p>
            </div>

            <div className="rounded-3xl border border-border-subtle bg-surface-muted p-6 space-y-4">
              <div className="flex items-baseline justify-between border-b border-border-subtle pb-4">
                <div>
                  <p className="text-xs font-medium text-muted">Ticket Price</p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-3xl text-ink">
                      ₹{pricing.price}
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                      INR
                    </span>
                    {showDiscount ? (
                      <span className="font-display text-base text-muted line-through">
                        ₹{pricing.regularPrice}
                      </span>
                    ) : null}
                  </div>
                </div>
                {showDiscount ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-kinford-yellow px-3 py-1 text-xs font-bold uppercase tracking-wide text-ink">
                    <Tag className="h-3 w-3" aria-hidden="true" />
                    Early Bird
                  </span>
                ) : null}
              </div>

              <div className="space-y-3 text-sm text-ink">
                <div className="flex items-start gap-3">
                  <Calendar className="h-4 w-4 shrink-0 text-kinford-red mt-0.5" aria-hidden="true" />
                  <span>{EVENT_CONFIG.DATE}</span>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="h-4 w-4 shrink-0 text-kinford-red mt-0.5" aria-hidden="true" />
                  <span>{EVENT_CONFIG.TIME}</span>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 shrink-0 text-kinford-red mt-0.5" aria-hidden="true" />
                  <span>{EVENT_CONFIG.VENUE_LINE}</span>
                </div>
              </div>
            </div>
          </aside>

          {/* Right: Form */}
          <section className="lg:col-span-7">
            <div className="rounded-3xl border border-border-subtle bg-white p-6 sm:p-8 shadow-sm">
              <RegistrationForm
                isSoldOut={seats.isSoldOut}
                maxTickets={maxTickets}
                ticketPrice={pricing.price}
                cashfreeMode={cashfreeMode}
              />
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
