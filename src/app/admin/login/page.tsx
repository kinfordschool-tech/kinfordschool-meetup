import type { Metadata } from "next";
import Link from "next/link";
import { EVENT_CONFIG } from "@/lib/config";
import { AdminLoginForm } from "@/components/AdminLoginForm";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-border-warm bg-surface p-8 shadow-md">
        <div>
          <h1 className="font-display text-2xl text-espresso">
            {EVENT_CONFIG.EVENT_NAME}
          </h1>
          <p className="mt-1 text-xs font-medium text-kinford-red">
            Admin · {EVENT_CONFIG.ORGANISER_BYLINE}
          </p>
        </div>

        <p className="mt-5 text-sm text-roast">
          Enter the organiser password to view registrations, manage ticket
          pricing, and export attendee lists.
        </p>

        <div className="mt-6">
          <AdminLoginForm />
        </div>

        <div className="mt-6 border-t border-border-warm pt-4 text-center">
          <Link
            href="/"
            className="text-xs font-medium text-roast hover:text-kinford-red underline underline-offset-4"
          >
            ← Return to public event page
          </Link>
        </div>
      </div>
    </main>
  );
}
