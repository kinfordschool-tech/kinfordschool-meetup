import type { MetadataRoute } from "next";
import { EVENT_CONFIG } from "@/config/event";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || `https://${EVENT_CONFIG.SITE_DOMAIN}`;
  const now = new Date();

  return [
    { url: `${siteUrl}/`, lastModified: now, priority: 1.0 },
    { url: `${siteUrl}/register`, lastModified: now, priority: 0.9 },
    { url: `${siteUrl}/contact`, lastModified: now, priority: 0.6 },
    { url: `${siteUrl}/terms`, lastModified: now, priority: 0.4 },
    { url: `${siteUrl}/privacy`, lastModified: now, priority: 0.4 },
    { url: `${siteUrl}/refund-policy`, lastModified: now, priority: 0.4 },
  ];
}
