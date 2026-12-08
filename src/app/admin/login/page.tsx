import type { Metadata } from "next";
import Link from "next/link";
import { Coffee } from "lucide-react";
import { EVENT_CONFIG } from "@/config/event";
import { AdminLoginForm } from "@/components/AdminLoginForm";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-border-warm bg-surface p-8 shadow-md">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-espresso text-amber-soft">
            <Coffee className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-display text-xl font-bold text-espresso">
              {EVENT_CONFIG.EVENT_NAME}
            </h1>
            <p className="text-xs font-medium text-roast">
              Admin · {EVENT_CONFIG.ORGANISER_BYLINE}
            </p>
          </div>
        </div>

        <p className="mt-5 text-sm text-roast">
          Enter the organiser password to view registrations, seat counts, and
          export attendee lists.
        </p>

        <div className="mt-6">
          <AdminLoginForm />
        </div>

        <div className="mt-6 border-t border-border-warm pt-4 text-center">
          <Link
            href="/"
            className="text-xs font-medium text-roast hover:text-espresso underline underline-offset-4"
          >
            ← Return to public event page
          </Link>
        </div>
      </div>
    </main>
  );
}
