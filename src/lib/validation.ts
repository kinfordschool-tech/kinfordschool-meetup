import { z } from "zod";
import { REFERRAL_SOURCES } from "@/lib/config";

const indianPhoneTransform = z
  .string()
  .trim()
  .transform((val) =>
    val.replace(/[\s\-+]/g, "").replace(/^91(?=\d{10}$)/, "")
  );

export const extraGuestSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Please enter guest's full name (at least 2 characters).")
    .max(100, "Full name must be 100 characters or fewer."),
  age: z.coerce
    .number({ error: "Please enter guest's age." })
    .int("Age must be a whole number.")
    .min(16, "Participants must be at least 16 years old.")
    .max(99, "Please enter a valid age."),
  occupation: z
    .string()
    .trim()
    .min(2, "Please enter guest's occupation or college.")
    .max(120, "Occupation/college must be 120 characters or fewer."),
  phone: z
    .string()
    .trim()
    .optional()
    .default("")
    .transform((val) =>
      val ? val.replace(/[\s\-+]/g, "").replace(/^91(?=\d{10}$)/, "") : ""
    )
    .refine((val) => val === "" || /^[6-9]\d{9}$/.test(val), {
      message: "Enter a valid 10-digit Indian mobile number or leave blank.",
    }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .default("")
    .refine(
      (val) => val === "" || z.string().email().safeParse(val).success,
      { message: "Enter a valid email address or leave blank." }
    ),
});

export const registrationSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters).")
    .max(100, "Full name must be 100 characters or fewer."),
  phone: indianPhoneTransform.refine((val) => /^[6-9]\d{9}$/.test(val), {
    message:
      "Enter a valid 10-digit Indian mobile number (starting with 6–9).",
  }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(120, "Email address is too long."),
  age: z.coerce
    .number({ error: "Please enter your age." })
    .int("Age must be a whole number.")
    .min(16, "Participants must be at least 16 years old.")
    .max(99, "Please enter a valid age."),
  occupation: z
    .string()
    .trim()
    .min(2, "Please enter your occupation or college.")
    .max(120, "Occupation/college must be 120 characters or fewer."),
  source: z.enum(REFERRAL_SOURCES, {
    error: "Please select how you heard about us.",
  }),
  tickets_count: z.coerce
    .number()
    .int()
    .min(1, "Select at least 1 ticket.")
    .max(5, "Maximum 5 tickets per booking.")
    .default(1),
  guests: z.array(extraGuestSchema).max(4).default([]),
});

export type ExtraGuestInput = z.infer<typeof extraGuestSchema>;
export type RegistrationInput = z.infer<typeof registrationSchema>;

export interface SeatAvailability {
  maxSeats: number;
  paidCount: number;
  pendingCount: number;
  seatsLeft: number;
  isSoldOut: boolean;
}
