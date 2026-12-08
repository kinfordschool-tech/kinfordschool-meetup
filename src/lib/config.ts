export const EVENT_CONFIG = {
  EVENT_NAME: "Coffee Meetup Calicut",
  ORGANISER: "Kinford School of Guidance",
  ORGANISER_BYLINE: "Organised by Kinford School of Guidance",
  TAGLINE:
    "30 people. One Sunday morning. Good coffee and real conversation. Organised by Kinford School of Guidance.",

  DATE: "Sunday, 13 December 2026",
  TIME: "10:00 AM to 12:30 PM IST",

  VENUE_LINE: "Venue shared after you register",
  LOCATION_NOTE:
    "Your venue will be shared by email and WhatsApp once your seat is confirmed. Calicut, Kerala.",
  ORGANISER_ADDRESS:
    "Kinford School of Guidance, Koodathai, Puthur, Thamarassery, Kozhikode, Kerala 673573",

  MAX_SEATS: 30,
  PENDING_HOLD_MINUTES: 10,

  CURRENCY: "INR",
  EARLY_BIRD_PRICE: 199,
  EARLY_BIRD_ACTIVE: true,
  REGULAR_PRICE: 399,

  CONTACT_EMAIL: "kinfordschool@gmail.com",
  CONTACT_PHONE: "+91 96563 24645",
  CONTACT_PHONE_RAW: "+919656324645",
  WHATSAPP_URL: "https://wa.me/919656324645",
  SITE_DOMAIN: "meetup.kinfordschool.com",
} as const;

export type PriceTier = "early_bird" | "regular";

export function getCurrentPrice(): number {
  return EVENT_CONFIG.EARLY_BIRD_ACTIVE
    ? EVENT_CONFIG.EARLY_BIRD_PRICE
    : EVENT_CONFIG.REGULAR_PRICE;
}

export function getPriceTier(): PriceTier {
  return EVENT_CONFIG.EARLY_BIRD_ACTIVE ? "early_bird" : "regular";
}

export const REFERRAL_SOURCES = [
  "Instagram",
  "WhatsApp / Community Group",
  "Friend or Colleague",
  "Kinford School of Guidance",
  "LinkedIn",
  "College / Campus",
  "Other",
] as const;
