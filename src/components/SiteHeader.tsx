import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EVENT_CONFIG } from "@/lib/config";

interface SiteHeaderProps {
  showRegisterCta?: boolean;
}

export function SiteHeader({ showRegisterCta = true }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-border-warm bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link
          href="/"
          className="group min-w-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-kinford-red rounded-lg"
        >
          <p className="font-display text-lg sm:text-xl leading-tight text-espresso truncate">
            {EVENT_CONFIG.EVENT_NAME}
          </p>
          <p className="text-[11px] sm:text-xs font-medium text-roast truncate">
            {EVENT_CONFIG.ORGANISER_BYLINE}
          </p>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-3 sm:gap-6">
          <Link
            href="/#agenda"
            className="hidden md:inline-block text-sm font-medium text-roast hover:text-kinford-red transition-colors"
          >
            Agenda
          </Link>
          <Link
            href="/#location"
            className="hidden md:inline-block text-sm font-medium text-roast hover:text-kinford-red transition-colors"
          >
            Location
          </Link>
          <Link
            href="/#faq"
            className="hidden sm:inline-block text-sm font-medium text-roast hover:text-kinford-red transition-colors"
          >
            FAQ
          </Link>
          <Link
            href="/contact"
            className="hidden sm:inline-block text-sm font-medium text-roast hover:text-kinford-red transition-colors"
          >
            Contact
          </Link>
          {showRegisterCta ? (
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-full bg-kinford-red px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition-colors hover:bg-kinford-red-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kinford-red"
            >
              <span>Register</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
