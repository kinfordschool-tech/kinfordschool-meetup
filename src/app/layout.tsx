import type { Metadata } from "next";
import "@fontsource/dm-serif-display/400.css";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import { EVENT_CONFIG } from "@/lib/config";
import { ToastProvider } from "@/components/ToastProvider";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || `https://${EVENT_CONFIG.SITE_DOMAIN}`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${EVENT_CONFIG.EVENT_NAME} | ${EVENT_CONFIG.ORGANISER_BYLINE}`,
    template: `%s | ${EVENT_CONFIG.EVENT_NAME}`,
  },
  description: `30 early founders. One room. Real problems, honest answers. ${EVENT_CONFIG.DATE}, ${EVENT_CONFIG.TIME}. ${EVENT_CONFIG.ORGANISER_BYLINE}.`,
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: EVENT_CONFIG.EVENT_NAME,
    title: `${EVENT_CONFIG.EVENT_NAME} (${EVENT_CONFIG.ORGANISER_BYLINE})`,
    description: `30 early founders. One room. Real problems, honest answers. ${EVENT_CONFIG.DATE}, ${EVENT_CONFIG.TIME}.`,
  },
  twitter: {
    card: "summary_large_image",
    title: `${EVENT_CONFIG.EVENT_NAME} | ${EVENT_CONFIG.ORGANISER_BYLINE}`,
    description: `30 early founders. One room. Real problems, honest answers. ${EVENT_CONFIG.DATE}, ${EVENT_CONFIG.TIME}.`,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col antialiased selection:bg-kinford-yellow-soft selection:text-espresso">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
