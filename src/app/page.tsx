import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  Clock,
  Coffee,
  MapPin,
  MessageCircle,
  Sparkles,
  Tag,
  Users,
} from "lucide-react";
import { EVENT_CONFIG, getCurrentPrice } from "@/lib/config";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SeatsCounter } from "@/components/SeatsCounter";
import {
  FloatingCoffeeBeans,
  LatteArtSwirl,
  SectionDivider,
  SteamWisps,
} from "@/components/CoffeeVisuals";
import { getSeatAvailability } from "@/lib/seats";

export const dynamic = "force-dynamic";

const EXPECT_CARDS = [
  {
    icon: Coffee,
    title: "Good coffee",
    description: "Freshly brewed, and snacks on us.",
  },
  {
    icon: Users,
    title: "Only 30 seats",
    description: "Small enough that you will actually talk to everyone.",
  },
  {
    icon: Sparkles,
    title: "New people",
    description: "Students, creators and working folks from around Calicut.",
  },
  {
    icon: MessageCircle,
    title: "Easy start",
    description: "No speeches. Come, sit, chat.",
  },
];

export default async function HomePage() {
  const seats = await getSeatAvailability();
  const currentPrice = getCurrentPrice();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader showRegisterCta={!seats.isSoldOut} />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border-warm bg-gradient-to-b from-background via-surface-muted/45 to-background">
          <FloatingCoffeeBeans />

          <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-accent/25 bg-amber-soft/75 px-3.5 py-1.5 text-xs font-semibold text-amber-accent">
                  <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{EVENT_CONFIG.ORGANISER_BYLINE}</span>
                </div>

                <h1 className="mt-5 font-display text-4xl font-normal tracking-tight text-espresso sm:text-5xl lg:text-6xl leading-[1.08]">
                  {EVENT_CONFIG.EVENT_NAME}
                </h1>

                <p className="mt-4 max-w-2xl text-base sm:text-lg leading-relaxed text-roast">
                  30 people. One Sunday morning. Good coffee and real conversation.{" "}
                  {EVENT_CONFIG.ORGANISER_BYLINE}.
                </p>

                {/* Key Event Meta Pills */}
                <div className="mt-7 grid gap-3 sm:grid-cols-2 max-w-xl">
                  <div className="flex items-start gap-3 rounded-2xl border border-border-warm bg-surface p-3.5 shadow-xs">
                    <Calendar className="h-5 w-5 shrink-0 text-amber-accent mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-medium text-roast">Date &amp; Time</p>
                      <p className="text-sm font-semibold text-espresso">{EVENT_CONFIG.DATE}</p>
                      <p className="text-xs text-roast flex items-center gap-1 mt-0.5">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>{EVENT_CONFIG.TIME}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-2xl border border-border-warm bg-surface p-3.5 shadow-xs">
                    <MapPin className="h-5 w-5 shrink-0 text-amber-accent mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-medium text-roast">Location</p>
                      <p className="text-sm font-semibold text-espresso">
                        {EVENT_CONFIG.VENUE_LINE}
                      </p>
                      <p className="text-xs text-roast mt-0.5">Calicut, Kerala</p>
                    </div>
                  </div>
                </div>

                {/* Price & Primary CTA */}
                <div className="mt-8 flex flex-wrap items-center gap-5">
                  {seats.isSoldOut ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex cursor-not-allowed items-center gap-2 rounded-full bg-roast/40 px-7 py-3.5 text-base font-semibold text-white"
                    >
                      Sold Out ({EVENT_CONFIG.MAX_SEATS}/{EVENT_CONFIG.MAX_SEATS} Paid)
                    </button>
                  ) : (
                    <Link
                      href="/register"
                      className="inline-flex items-center gap-2 rounded-full bg-espresso px-7 py-3.5 text-base font-semibold text-background shadow-md transition-all hover:bg-espresso-light hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-accent"
                    >
                      <span>Register Now</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}

                  <div className="flex items-center gap-3">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-3xl text-espresso">
                        ₹{currentPrice}
                      </span>
                      <span className="text-xs font-semibold uppercase tracking-wide text-roast">
                        INR
                      </span>
                      {EVENT_CONFIG.EARLY_BIRD_ACTIVE ? (
                        <span className="font-display text-lg text-roast/70 line-through">
                          ₹{EVENT_CONFIG.REGULAR_PRICE}
                        </span>
                      ) : null}
                    </div>
                    {EVENT_CONFIG.EARLY_BIRD_ACTIVE ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-bright px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-white shadow-xs">
                        <Tag className="h-3 w-3" aria-hidden="true" />
                        Early Bird
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="mt-7">
                  <SeatsCounter initialData={seats} variant="hero" />
                </div>
              </div>

              {/* Hero Visual Seat Pass Card */}
              <div className="relative lg:col-span-5">
                <SteamWisps />
                <div className="relative overflow-hidden rounded-3xl border border-border-warm bg-espresso p-7 sm:p-9 text-background shadow-xl">
                  <LatteArtSwirl />
                  <div className="relative flex items-center justify-between border-b border-white/15 pb-5">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-amber-soft">
                        Seat Pass
                      </p>
                      <p className="mt-1 font-display text-2xl text-white">
                        {EVENT_CONFIG.EVENT_NAME}
                      </p>
                    </div>
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-accent text-white">
                      <Coffee className="h-6 w-6" aria-hidden="true" />
                    </span>
                  </div>

                  <dl className="relative mt-6 space-y-4 text-sm">
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-background/70">Organiser</dt>
                      <dd className="font-semibold text-amber-soft text-right">
                        {EVENT_CONFIG.ORGANISER}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-background/70">Date</dt>
                      <dd className="font-semibold text-white text-right">
                        {EVENT_CONFIG.DATE}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-background/70">Location</dt>
                      <dd className="font-semibold text-white text-right">
                        {EVENT_CONFIG.VENUE_LINE}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-background/70">Capacity</dt>
                      <dd className="font-semibold text-white">
                        {EVENT_CONFIG.MAX_SEATS} seats only
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-background/70">Includes</dt>
                      <dd className="font-semibold text-white text-right">
                        Coffee and snacks
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* What the morning looks like */}
        <section id="expect" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-accent">
              What to expect
            </p>
            <h2 className="mt-2 font-display text-3xl text-espresso sm:text-4xl">
              What the morning looks like
            </h2>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {EXPECT_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.title}
                  className="group rounded-2xl border border-border-warm bg-surface p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-soft text-amber-accent transition-colors group-hover:bg-espresso group-hover:text-amber-soft">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 font-display text-xl text-espresso">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-roast">
                    {card.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <SectionDivider icon="bean" />

        {/* Live Seats Banner */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <SeatsCounter initialData={seats} variant="banner" />
        </section>

        <SectionDivider icon="cup" />

        {/* Location Section */}
        <section
          id="location"
          className="border-y border-border-warm bg-surface-muted/60 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-espresso text-amber-soft">
              <MapPin className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-4 text-xs font-bold uppercase tracking-widest text-amber-accent">
              Location
            </p>
            <h2 className="mt-2 font-display text-3xl text-espresso sm:text-4xl">
              Calicut, Kerala
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-roast">
              {EVENT_CONFIG.LOCATION_NOTE}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-sm font-medium text-espresso">
              <span className="inline-flex items-center gap-2">
                <Calendar className="h-4 w-4 text-amber-accent" aria-hidden="true" />
                <span>{EVENT_CONFIG.DATE}</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-accent" aria-hidden="true" />
                <span>{EVENT_CONFIG.TIME}</span>
              </span>
            </div>

            {!seats.isSoldOut ? (
              <div className="mt-8">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-full bg-amber-accent px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-amber-bright"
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
            <p className="text-xs font-bold uppercase tracking-widest text-amber-accent">
              FAQ
            </p>
            <h2
              id="faq-heading"
              className="mt-2 font-display text-3xl text-espresso sm:text-4xl"
            >
              Common Questions
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            <details className="group rounded-2xl border border-border-warm bg-surface shadow-xs open:shadow-sm">
              <summary className="flex cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left text-base font-semibold text-espresso select-none focus-visible:outline-2 focus-visible:outline-amber-accent rounded-2xl">
                <span>Who is organising this?</span>
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-roast transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="px-6 pb-5 pt-1 text-sm leading-relaxed text-roast">
                Kinford School of Guidance. This is a separate coffee meetup, not a
                Kinford class or program.
              </div>
            </details>

            <details className="group rounded-2xl border border-border-warm bg-surface shadow-xs open:shadow-sm">
              <summary className="flex cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left text-base font-semibold text-espresso select-none focus-visible:outline-2 focus-visible:outline-amber-accent rounded-2xl">
                <span>What does the ₹199 cover?</span>
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-roast transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="px-6 pb-5 pt-1 text-sm leading-relaxed text-roast">
                Your seat, coffee and snacks.
              </div>
            </details>

            <details className="group rounded-2xl border border-border-warm bg-surface shadow-xs open:shadow-sm">
              <summary className="flex cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left text-base font-semibold text-espresso select-none focus-visible:outline-2 focus-visible:outline-amber-accent rounded-2xl">
                <span>Why only 30 seats?</span>
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-roast transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="px-6 pb-5 pt-1 text-sm leading-relaxed text-roast">
                So everyone gets to talk to everyone. When the seats are gone,
                registration closes.
              </div>
            </details>

            <details className="group rounded-2xl border border-border-warm bg-surface shadow-xs open:shadow-sm">
              <summary className="flex cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left text-base font-semibold text-espresso select-none focus-visible:outline-2 focus-visible:outline-amber-accent rounded-2xl">
                <span>Can I get a refund?</span>
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-roast transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="px-6 pb-5 pt-1 text-sm leading-relaxed text-roast">
                You get a full refund if you cancel at least 48 hours before the
                event, or if the organisers cancel. Read the full terms on our{" "}
                <Link
                  href="/refunds"
                  className="font-semibold text-espresso underline underline-offset-4 hover:text-amber-accent"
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
