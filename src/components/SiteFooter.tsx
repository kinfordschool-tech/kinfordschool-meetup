import Link from "next/link";
import { Mail, Phone, MapPin, MessageCircle } from "lucide-react";
import { EVENT_CONFIG } from "@/lib/config";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border-warm bg-espresso text-background/90">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <p className="font-display text-xl text-white">
              {EVENT_CONFIG.EVENT_NAME}
            </p>
            <p className="mt-1 text-xs font-semibold text-kinford-yellow">
              {EVENT_CONFIG.ORGANISER_BYLINE}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-background/75">
              A closed-room gathering of 30 early founders in Calicut, organised by
              Kinford School of Guidance.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-kinford-yellow">
              Organiser &amp; Contact
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-background/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-kinford-yellow" aria-hidden="true" />
                <span>{EVENT_CONFIG.ORGANISER_ADDRESS}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-kinford-yellow" aria-hidden="true" />
                <a
                  href={`mailto:${EVENT_CONFIG.CONTACT_EMAIL}`}
                  className="hover:text-white underline-offset-4 hover:underline"
                >
                  {EVENT_CONFIG.CONTACT_EMAIL}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-kinford-yellow" aria-hidden="true" />
                <a
                  href={`tel:${EVENT_CONFIG.CONTACT_PHONE_RAW}`}
                  className="hover:text-white underline-offset-4 hover:underline"
                >
                  {EVENT_CONFIG.CONTACT_PHONE}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MessageCircle className="h-4 w-4 shrink-0 text-kinford-yellow" aria-hidden="true" />
                <a
                  href={EVENT_CONFIG.WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white underline-offset-4 hover:underline"
                >
                  Chat on WhatsApp
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-kinford-yellow">
              Policies &amp; Info
            </h2>
            <ul className="mt-4 grid grid-cols-2 gap-2.5 text-sm text-background/80">
              <li>
                <Link href="/register" className="hover:text-white hover:underline underline-offset-4">
                  Register
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white hover:underline underline-offset-4">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white hover:underline underline-offset-4">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white hover:underline underline-offset-4">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/refunds" className="hover:text-white hover:underline underline-offset-4">
                  Refund Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-background/65">
          <p>
            © {new Date().getFullYear()} {EVENT_CONFIG.EVENT_NAME}.{" "}
            <strong className="font-semibold text-kinford-yellow">
              {EVENT_CONFIG.ORGANISER_BYLINE}
            </strong>
          </p>
          <p>Calicut, Kerala</p>
        </div>
      </div>
    </footer>
  );
}
