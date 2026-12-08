import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EVENT_CONFIG } from "@/lib/config";
import { Logo } from "@/components/Logo";

interface SiteHeaderProps {
  showRegisterCta?: boolean;
}

export function SiteHeader({ showRegisterCta = true }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-border-warm bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-accent rounded-lg"
        >
          <Logo size={42} />
          <div className="min-w-0">
            <p className="font-display text-base sm:text-lg leading-tight text-espresso truncate">
              {EVENT_CONFIG.EVENT_NAME}
            </p>
            <p className="text-[11px] sm:text-xs font-medium text-roast truncate">
              {EVENT_CONFIG.ORGANISER_BYLINE}
            </p>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-2 sm:gap-6">
          <Link
            href="/#expect"
            className="hidden md:inline-block text-sm font-medium text-roast hover:text-espresso transition-colors"
          >
            Morning Plan
          </Link>
          <Link
            href="/#location"
            className="hidden md:inline-block text-sm font-medium text-roast hover:text-espresso transition-colors"
          >
            Location
          </Link>
          <Link
            href="/#faq"
            className="hidden sm:inline-block text-sm font-medium text-roast hover:text-espresso transition-colors"
          >
            FAQ
          </Link>
          <Link
            href="/contact"
            className="hidden sm:inline-block text-sm font-medium text-roast hover:text-espresso transition-colors"
          >
            Contact
          </Link>
          {showRegisterCta ? (
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs sm:text-sm font-semibold text-background shadow-sm transition-all hover:bg-espresso-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-accent"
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
