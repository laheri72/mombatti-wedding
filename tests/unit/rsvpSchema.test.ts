import { describe, expect, it } from "vitest";
import { createRsvpSchema, normalizePhoneToE164 } from "../../src/lib/rsvpSchema";

describe("normalizePhoneToE164", () => {
  it("normalizes Indian 10-digit numbers only when +91 is explicitly selected", () => {
    expect(normalizePhoneToE164("9876543210", "+91")).toBe("+919876543210");
    expect(normalizePhoneToE164("09876543210", "+91")).toBe("+919876543210");
    expect(normalizePhoneToE164("987654321", "+91")).toBeNull();
  });

  it("never guesses +91 when country code is missing or another country is selected", () => {
    expect(normalizePhoneToE164("9876543210", "")).toBeNull();
    expect(normalizePhoneToE164("91234567", "+65")).toBe("+6591234567");
    expect(normalizePhoneToE164("4155552671", "+1")).toBe("+14155552671");
    expect(normalizePhoneToE164("+44 7700 900077", "+91")).toBe("+447700900077");
    expect(normalizePhoneToE164("00971501234567", "+91")).toBe("+971501234567");
  });
});

describe("createRsvpSchema", () => {
  const schema = createRsvpSchema({
    maxParty: 4,
    allowedEvents: ["e1", "e3"],
  });

  const base = {
    name: "Ali Bhai",
    countryCode: "+91",
    phone: "9876543210",
    status: "yes" as const,
    events: { e1: true, e2: false, e3: true },
    adults: 2,
    kids: 2,
    partyNames: "",
    city: "Indore",
    arrival: "",
    message: "Mubarak!",
    showOnWall: true,
    consent: true,
  };

  it("accepts combined adults + kids equal to maxParty", () => {
    expect(schema.safeParse(base).success).toBe(true);
  });

  it("rejects adults + kids over maxParty", () => {
    const res = schema.safeParse({ ...base, adults: 3, kids: 2 });
    expect(res.success).toBe(false);
  });

  it("rejects disallowed events", () => {
    const res = schema.safeParse({
      ...base,
      events: { e1: true, e2: true, e3: false },
    });
    expect(res.success).toBe(false);
  });

  it("requires consent and allows zero guests for no status", () => {
    expect(schema.safeParse({ ...base, consent: false }).success).toBe(false);
    expect(
      schema.safeParse({
        ...base,
        status: "no",
        adults: 0,
        kids: 0,
        events: { e1: false, e2: false, e3: false },
      }).success,
    ).toBe(true);
  });
});
