import { describe, expect, it } from "vitest";
import { wedding } from "../../src/data/wedding";
import {
  formatIstDate,
  formatIstTime,
  formatIstWeekday,
  getEventPhase,
  getWeddingPageState,
  parseIstIso,
} from "../../src/lib/time";
import { detectMotionTier } from "../../src/lib/motionTier";

describe("wedding data source of truth", () => {
  it("derives groom father and family signoff from the single surname field", () => {
    expect(wedding.familySurname).toBe("Mombatti wala");
    expect(wedding.groom.father).toBe("Mufaddal Bhai Mombatti wala");
    expect(wedding.familySignoff).toBe("Mombatti wala family na salaam");
  });

  it("keeps verified Maps links and omits event end times", () => {
    expect(wedding.venue.address).toBeNull();
    expect(wedding.venue.entranceNote).toBeNull();
    expect(wedding.venue.coordinates).toBeNull();
    expect(wedding.venue.mapsUrl).toBe("https://maps.app.goo.gl/CxNrWsPTGk9KTQDe9");
    expect(wedding.venue.mapsEmbedUrl).toContain("https://www.google.com/maps/embed?");

    expect(wedding.events).toHaveLength(3);
    for (const ev of wedding.events) {
      expect(ev.endsAt).toBeNull();
      expect(ev.venueId).toBe("main-venue");
    }
    const thursday = wedding.events.find((e) => e.id === "e3");
    expect(thursday?.name).toBe("Darees & Walima");
    expect(thursday?.ribbon).toBe("Shaadi");
  });

  it("preserves Hijri capitalization rules and verbatim groom message", () => {
    expect(wedding.mainHijriDate).toBe("7th Shaban ul Karim 1448 H");
    expect(wedding.events[0]?.hijriLabel).toBe("6th Shaban ul karim");
    expect(wedding.events[1]?.hijriLabel).toBe("6th Shaban ul karim");
    expect(wedding.events[2]?.hijriLabel).toBe("7th Shaban ul karim 1448 H");

    expect(wedding.groomMessage).toEqual([
      "Assalamo Alaikum Ya Habibi! ❤️",
      "Alhamdolillah, Aakhir Kaar Mara Shadi No Waqat Awi Gayo Che!",
      "Aapne Tahe Dil Ni Khushi Na Sath, Ane Ma'al ikram Dawat Pesh Karu chu Ke Mara Shadi Na Mubarak Moke Par Zaroor Tashreef Laujo.",
      "Aapni Mojudgi Mara Masarrat Ne Aur Bhi Wadhawi Dese.",
      "Dawat Namo Moklo Che.",
      "Aapne Awanuj Che, Koi Bahano Nai Chale!😂",
      "Inshallah An-qareeb Mulaqaat thase! 🥳",
    ]);
  });
});

describe("IST time helpers", () => {
  it("formats schedule in Asia/Kolkata regardless of runtime timezone", () => {
    expect(formatIstWeekday("2027-01-14T12:30:00+05:30")).toBe("Thursday");
    expect(formatIstDate("2027-01-14T12:30:00+05:30")).toBe("14 January 2027");
    expect(formatIstTime("2027-01-14T12:30:00+05:30")).toBe("12:30 PM");
    expect(formatIstTime("2027-01-13T10:00:00+05:30")).toBe("10:00 AM");
    expect(formatIstTime("2027-01-13T19:30:00+05:30")).toBe("7:30 PM");
  });

  it("computes page state and event phases without invented end-times", () => {
    const mainMs = parseIstIso(wedding.mainDateIso);
    expect(getWeddingPageState(mainMs - 1000)).toBe("day2-pre");
    expect(getWeddingPageState(mainMs)).toBe("wedding-day");
    expect(getWeddingPageState(parseIstIso(wedding.afterEventModeAt))).toBe("after-event");

    const e1 = wedding.events[0]!.startsAt;
    expect(getEventPhase(e1, parseIstIso(e1) - 1000)).toBe("upcoming");
    expect(getEventPhase(e1, parseIstIso(e1))).toBe("started");
    expect(getEventPhase(e1, parseIstIso("2027-01-14T00:00:00+05:30"))).toBe("past");
  });
});

describe("motionTier", () => {
  it("returns static on SSR when window is undefined", () => {
    expect(detectMotionTier()).toBe("static");
  });
});
