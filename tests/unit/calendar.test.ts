import { describe, expect, it } from "vitest";
import { wedding } from "../../src/data/wedding";
import {
  buildAllEventsIcs,
  buildEventIcs,
  buildGoogleCalendarUrl,
  toIcsUtc,
} from "../../src/lib/calendar";

describe("calendar UTC conversions and .ics generation", () => {
  it("converts e1, e2, e3 IST timestamps to exact UTC values", () => {
    const [e1, e2, e3] = wedding.events;
    expect(toIcsUtc(e1!.startsAt)).toBe("20270113T043000Z");
    expect(toIcsUtc(e2!.startsAt)).toBe("20270113T140000Z");
    expect(toIcsUtc(e3!.startsAt)).toBe("20270114T070000Z");
  });

  it("builds single-event .ics with DTSTART only (omits DTEND and VALARM)", () => {
    const e3 = wedding.events[2]!;
    const ics = buildEventIcs(e3, {
      nowMs: Date.parse("2026-11-28T12:00:00Z"),
      siteUrl: "https://mombatti-wedding.pages.dev",
    });

    expect(ics).toContain("BEGIN:VCALENDAR\r\n");
    expect(ics).toContain("DTSTART:20270114T070000Z\r\n");
    expect(ics).not.toContain("DTEND");
    expect(ics).not.toContain("VALARM");
    expect(ics).toContain("SUMMARY:Darees & Walima (Shaadi) — Mulla Mohammed weds Fatema\r\n");
    expect(ics).toContain("LOCATION:Mazaar e Najmi\\, Ujjain\r\n");
    expect(ics).toContain("URL:https://maps.app.goo.gl/CxNrWsPTGk9KTQDe9\r\n");
  });

  it("builds combined 3-event .ics with all confirmed DTSTARTs and zero DTENDs", () => {
    const ics = buildAllEventsIcs({ nowMs: Date.parse("2026-11-28T12:00:00Z") });
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(ics).toContain("DTSTART:20270113T043000Z");
    expect(ics).toContain("DTSTART:20270113T140000Z");
    expect(ics).toContain("DTSTART:20270114T070000Z");
    expect(ics).not.toContain("DTEND");
  });

  it("builds Google Calendar template URL with 1-hour technical placeholder and disclosure", () => {
    const [e1, e2, e3] = wedding.events;
    const url1 = new URL(buildGoogleCalendarUrl(e1!));
    expect(url1.searchParams.get("dates")).toBe("20270113T043000Z/20270113T053000Z");

    const url2 = new URL(buildGoogleCalendarUrl(e2!));
    expect(url2.searchParams.get("dates")).toBe("20270113T140000Z/20270113T150000Z");

    const url3 = new URL(buildGoogleCalendarUrl(e3!, "https://mombatti-wedding.pages.dev"));
    expect(url3.searchParams.get("dates")).toBe("20270114T070000Z/20270114T080000Z");
    expect(url3.searchParams.get("ctz")).toBe("Asia/Kolkata");
    expect(url3.searchParams.get("details")).toContain("1-hour calendar placeholder applied");
  });
});
