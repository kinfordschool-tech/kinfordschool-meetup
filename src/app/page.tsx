import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Calendar,
  ChevronDown,
  Clock,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Tag,
  Users,
} from "lucide-react";
import { EVENT_CONFIG } from "@/lib/config";
import { getTicketPricing } from "@/lib/settings";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PendingOrderWatcher } from "@/components/PendingOrderWatcher";
import { getSeatAvailability } from "@/lib/seats";

export const dynamic = "force-dynamic";

const FORMAT_CARDS = [
  {
    icon: Users,
    title: "Only 30 seats",
    description: "Small enough that everyone at the table gets heard.",
  },
  {
    icon: Briefcase,
    title: "Built around early-stage work",
    description:
      "Finding first customers, validating ideas, pricing, first hires, funding, co-founder issues, operations, and mistakes made along the way.",
  },
  {
    icon: MessageSquare,
    title: "Real problems, no pitches",
    description:
      "Put down the real problems you faced while building and hear how others handled them.",
  },
  {
    icon: ShieldCheck,
    title: "Easy start, no speeches",
    description: "No stage talks or slide decks. Sit down and talk openly.",
  },
];

const AGENDA_STEPS = [
  {
    step: "01",
    title: "Arrive and settle in",
    detail: "Check in, take your seat at the table, and meet the room.",
  },
  {
    step: "02",
    title: "Founders put their problems on the table",
    detail:
      "Share a real blocker, decision, or mistake from building your company.",
  },
  {
    step: "03",
    title: "Open discussion",
    detail:
      "Practical answers from people who have handled the same challenges.",
  },
  {
    step: "04",
    title: "Closing and connections",
    detail: "Wrap up key takeaways and exchange contacts with the room.",
  },
];

export default async function HomePage() {
  const [seats, pricing] = await Promise.all([
    getSeatAvailability(),
    getTicketPricing(),
  ]);

  const showDiscount =
    pricing.regularPrice !== null && pricing.regularPrice > pricing.price;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <PendingOrderWatcher />
      <SiteHeader showRegisterCta={!seats.isSoldOut} />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-border-subtle bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center rounded-full bg-kinford-yellow px-3.5 py-1.5 text-xs font-bold text-ink">
                  <span>{EVENT_CONFIG.ORGANISER_BYLINE}</span>
                </div>

                <h1 className="mt-5 font-display text-4xl font-normal tracking-tight text-ink sm:text-5xl lg:text-6xl leading-[1.08]">
                  {EVENT_CONFIG.EVENT_NAME}
                </h1>

                <p className="mt-4 max-w-2xl text-base sm:text-lg leading-relaxed text-body">
                  {EVENT_CONFIG.TAGLINE}
                </p>

                {/* Key Event Meta Pills */}
                <div className="mt-7 grid gap-3 sm:grid-cols-2 max-w-xl">
                  <div className="flex items-start gap-3 rounded-2xl border border-border-subtle bg-surface-muted p-4">
                    <Calendar className="h-5 w-5 shrink-0 text-kinford-red mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-medium text-muted">Date &amp; Time</p>
                      <p className="text-sm font-semibold text-ink">{EVENT_CONFIG.DATE}</p>
                      <p className="text-xs text-body flex items-center gap-1 mt-0.5">
                        <Clock className="h-3 w-3 text-kinford-red" aria-hidden="true" />
                        <span>{EVENT_CONFIG.TIME}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-2xl border border-border-subtle bg-surface-muted p-4">
                    <MapPin className="h-5 w-5 shrink-0 text-kinford-red mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-medium text-muted">Location</p>
                      <p className="text-sm font-semibold text-ink">
                        {EVENT_CONFIG.VENUE_LINE}
                      </p>
                      <p className="text-xs text-body mt-0.5">Calicut, Kerala</p>
                    </div>
                  </div>
                </div>

                {/* Price & Primary CTA */}
                <div className="mt-8 flex flex-wrap items-center gap-5">
                  {seats.isSoldOut ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex cursor-not-allowed items-center gap-2 rounded-full bg-border-subtle px-7 py-3.5 text-base font-semibold text-muted"
                    >
                      Registration Closed
                    </button>
                  ) : (
                    <Link
                      href="/register"
                      className="inline-flex items-center gap-2 rounded-full bg-kinford-red px-7 py-3.5 text-base font-semibold text-white shadow-md transition-colors hover:bg-kinford-red-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kinford-red"
                    >
                      <span>Register Now</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}

                  <div className="flex items-center gap-3">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-3xl text-ink">
                        ₹{pricing.price}
                      </span>
                      <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                        INR
                      </span>
                      {showDiscount ? (
                        <span className="font-display text-lg text-muted line-through">
                          ₹{pricing.regularPrice}
                        </span>
                      ) : null}
                    </div>
                    {showDiscount ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-kinford-yellow px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-ink shadow-xs">
                        <Tag className="h-3 w-3" aria-hidden="true" />
                        Early Bird
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Hero Visual Seat Pass Card */}
              <div className="relative lg:col-span-5">
                <div className="relative overflow-hidden rounded-3xl bg-kinford-dark p-7 sm:p-9 text-white shadow-xl">
                  <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-5">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-widest text-kinford-yellow">
                        Seat Pass
                      </p>
                      <p className="mt-1 font-display text-2xl text-white">
                        {EVENT_CONFIG.EVENT_NAME}
                      </p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap rounded-full bg-kinford-yellow px-3 py-1 text-xs font-bold text-ink">
                      30 Seats
                    </span>
                  </div>

                  <dl className="mt-6 space-y-4 text-sm">
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-white/75">Organiser</dt>
                      <dd className="font-semibold text-kinford-yellow text-right">
                        {EVENT_CONFIG.ORGANISER}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-white/75">Date</dt>
                      <dd className="font-semibold text-white text-right">
                        {EVENT_CONFIG.DATE}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-white/75">Time</dt>
                      <dd className="font-semibold text-white text-right">
                        {EVENT_CONFIG.TIME}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-white/75">Location</dt>
                      <dd className="font-semibold text-white text-right">
                        {EVENT_CONFIG.VENUE_LINE}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-white/75">Capacity</dt>
                      <dd className="font-semibold text-white">
                        {EVENT_CONFIG.MAX_SEATS} seats only
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Format Cards */}
        <section className="bg-surface-muted py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-kinford-red">
                The Room
              </p>
              <h2 className="mt-2 font-display text-3xl text-ink sm:text-4xl">
                Real conversation, practical answers
              </h2>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {FORMAT_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <article
                    key={card.title}
                    className="group rounded-2xl border border-border-subtle bg-white p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-kinford-tint text-kinford-red transition-colors group-hover:bg-kinford-red group-hover:text-white">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 font-display text-xl text-ink">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-body">
                      {card.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Agenda Section */}
        <section id="agenda" className="border-t border-border-subtle bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-kinford-red">
                Agenda
              </p>
              <h2 className="mt-2 font-display text-3xl text-ink sm:text-4xl">
                How the session runs
              </h2>
            </div>

            <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {AGENDA_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="rounded-2xl border border-border-subtle bg-surface-muted p-6"
                >
                  <span className="inline-block rounded-full bg-kinford-yellow px-2.5 py-0.5 font-mono text-xs font-bold text-ink">
                    {item.step}
                  </span>
                  <h3 className="mt-4 font-display text-lg text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-body">
                    {item.detail}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Location Section */}
        <section
          id="location"
          className="border-y border-border-subtle bg-kinford-tint py-16 sm:py-20"
        >
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-kinford-red text-white">
              <MapPin className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-4 text-xs font-bold uppercase tracking-widest text-kinford-red">
              Location
            </p>
            <h2 className="mt-2 font-display text-3xl text-ink sm:text-4xl">
              Calicut, Kerala
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-body">
              {EVENT_CONFIG.LOCATION_NOTE}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-sm font-medium text-ink">
              <span className="inline-flex items-center gap-2">
                <Calendar className="h-4 w-4 text-kinford-red" aria-hidden="true" />
                <span>{EVENT_CONFIG.DATE}</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock className="h-4 w-4 text-kinford-red" aria-hidden="true" />
                <span>{EVENT_CONFIG.TIME}</span>
              </span>
            </div>

            {!seats.isSoldOut ? (
              <div className="mt-8">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-full bg-kinford-red px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-kinford-red-dark"
                >
                  <span>Reserve your seat</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : null}
          </div>
        </section>

        {/* FAQ Section */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20"
        >
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-kinford-red">
              FAQ
            </p>
            <h2
              id="faq-heading"
              className="mt-2 font-display text-3xl text-ink sm:text-4xl"
            >
              Common Questions
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            <details className="group rounded-2xl border border-border-subtle bg-white shadow-xs open:shadow-sm">
              <summary className="flex cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left text-base font-semibold text-ink select-none focus-visible:outline-2 focus-visible:outline-kinford-red rounded-2xl">
                <span>Who is organising this?</span>
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="px-6 pb-5 pt-1 text-sm leading-relaxed text-body">
                Kinford School of Guidance.
              </div>
            </details>

            <details className="group rounded-2xl border border-border-subtle bg-white shadow-xs open:shadow-sm">
              <summary className="flex cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left text-base font-semibold text-ink select-none focus-visible:outline-2 focus-visible:outline-kinford-red rounded-2xl">
                <span>Why only 30 seats?</span>
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="px-6 pb-5 pt-1 text-sm leading-relaxed text-body">
                So everyone in the room can speak openly and get practical
                answers. When the 30 seats are gone, registration closes.
              </div>
            </details>

            <details className="group rounded-2xl border border-border-subtle bg-white shadow-xs open:shadow-sm">
              <summary className="flex cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left text-base font-semibold text-ink select-none focus-visible:outline-2 focus-visible:outline-kinford-red rounded-2xl">
                <span>Can I get a refund?</span>
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="px-6 pb-5 pt-1 text-sm leading-relaxed text-body">
                No refund, except if the organisers cancel the event, in which
                case the ticket amount is refunded. Read more on our{" "}
                <Link
                  href="/refunds"
                  className="font-semibold text-kinford-red underline underline-offset-4 hover:text-kinford-red-dark"
                >
                  Refund Policy page
                </Link>
                .
              </div>
            </details>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
