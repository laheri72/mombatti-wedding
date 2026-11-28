import { z } from "zod";
import type { EventId } from "../data/wedding";

export interface CountryDialCode {
  readonly code: string;
  readonly label: string;
}

export const COUNTRY_DIAL_CODES: readonly CountryDialCode[] = [
  { code: "+91", label: "India (+91)" },
  { code: "+971", label: "UAE (+971)" },
  { code: "+1", label: "US / Canada (+1)" },
  { code: "+44", label: "UK (+44)" },
  { code: "+65", label: "Singapore (+65)" },
  { code: "+966", label: "Saudi Arabia (+966)" },
  { code: "+965", label: "Kuwait (+965)" },
  { code: "+974", label: "Qatar (+974)" },
  { code: "+968", label: "Oman (+968)" },
  { code: "+61", label: "Australia (+61)" },
  { code: "+254", label: "Kenya (+254)" },
  { code: "+255", label: "Tanzania (+255)" },
] as const;

export const DEFAULT_MAX_PARTY = 10;

/**
 * Normalizes a phone number into strict E.164 using explicit countryCode when
 * the input does not start with '+' or '00'. Never guesses +91.
 */
export function normalizePhoneToE164(value: string, countryCode: string): string | null {
  let raw = value.trim();
  if (!raw) return null;

  if (raw.startsWith("00")) {
    raw = `+${raw.slice(2)}`;
  }

  if (raw.startsWith("+")) {
    const digits = raw.slice(1).replace(/\D/g, "");
    return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
  }

  const cc = countryCode.replace(/\D/g, "");
  if (!/^[1-9]\d{0,3}$/.test(cc)) {
    return null;
  }

  let national = raw.replace(/\D/g, "");
  if (cc === "91" && national.length === 11 && national.startsWith("0")) {
    national = national.slice(1);
  }
  if (cc === "91" && national.length !== 10) {
    return null;
  }

  const digits = `${cc}${national}`;
  return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
}

export interface RsvpFormValues {
  name: string;
  countryCode: string;
  phone: string;
  status: "yes" | "maybe" | "no";
  events: Record<EventId, boolean>;
  adults: number;
  kids: number;
  partyNames: string;
  city: string;
  arrival: string;
  message: string;
  showOnWall: boolean;
  consent: boolean;
}

export function createRsvpSchema(options: {
  maxParty: number;
  allowedEvents: readonly EventId[];
}) {
  const { maxParty, allowedEvents } = options;

  return z
    .object({
      name: z
        .string()
        .trim()
        .min(2, "Please enter your name (at least 2 characters).")
        .max(80, "Name must be 80 characters or fewer."),
      countryCode: z.string().trim(),
      phone: z.string().trim().min(1, "Please enter your WhatsApp number."),
      status: z.enum(["yes", "maybe", "no"]),
      events: z.object({
        e1: z.boolean(),
        e2: z.boolean(),
        e3: z.boolean(),
      }),
      adults: z.number().int("Enter a whole number."),
      kids: z.number().int("Enter a whole number.").min(0, "Children cannot be negative."),
      partyNames: z.string().trim().max(300, "Must be 300 characters or fewer."),
      city: z.string().trim().max(60, "City must be 60 characters or fewer."),
      arrival: z.string().trim().max(40, "Arrival note must be 40 characters or fewer."),
      message: z.string().trim().max(280, "Wish must be 280 characters or fewer."),
      showOnWall: z.boolean(),
      consent: z.boolean(),
    })
    .superRefine((val, ctx) => {
      const normalized = normalizePhoneToE164(val.phone, val.countryCode);
      if (!normalized) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["phone"],
          message:
            val.countryCode === "+91"
              ? "Please enter a valid 10-digit Indian WhatsApp number (or include +country code)."
              : "Please enter a valid WhatsApp number with country code.",
        });
      }

      if (!val.consent) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["consent"],
          message: "Please accept the privacy notice to continue.",
        });
      }

      if (val.status === "no") {
        return;
      }

      const selected = (["e1", "e2", "e3"] as const).filter((id) => val.events[id]);
      if (selected.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["events"],
          message: "Please select at least one function.",
        });
      }

      for (const id of selected) {
        if (!allowedEvents.includes(id)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["events"],
            message: "One or more selected functions are not part of this invitation.",
          });
        }
      }

      if (val.adults < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["adults"],
          message: "At least 1 adult is required when attending.",
        });
      }

      if (val.adults + val.kids > maxParty) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["adults"],
          message: `Total guests (adults + children) cannot exceed ${maxParty} for this invitation.`,
        });
      }
    });
}
