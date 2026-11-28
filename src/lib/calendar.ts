import { wedding, type WeddingEvent } from "../data/wedding";
import { formatIstDate, formatIstTime, parseIstIso } from "./time";

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Formats an epoch millisecond timestamp as a UTC iCalendar timestamp (YYYYMMDDTHHMMSSZ).
 */
export function formatUtcTimestampFromMs(ms: number): string {
  const d = new Date(ms);
  return (
    String(d.getUTCFullYear()) +
    pad2(d.getUTCMonth() + 1) +
    pad2(d.getUTCDate()) +
    "T" +
    pad2(d.getUTCHours()) +
    pad2(d.getUTCMinutes()) +
    pad2(d.getUTCSeconds()) +
    "Z"
  );
}

/**
 * Converts an explicit IST ISO-8601 string (+05:30) to UTC iCalendar format (YYYYMMDDTHHMMSSZ).
 */
export function toIcsUtc(isoString: string): string {
  return formatUtcTimestampFromMs(parseIstIso(isoString));
}

function escapeIcsText(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll("\r\n", "\\n")
    .replaceAll("\n", "\\n")
    .replaceAll(",", "\\,")
    .replaceAll(";", "\\;");
}

function buildEventSummary(event: WeddingEvent): string {
  const label = event.ribbon ? `${event.name} (${event.ribbon})` : event.name;
  return `${label} — ${wedding.siteTitle}`;
}

function buildEventDescription(event: WeddingEvent, siteUrl?: string): string {
  const parts = [
    `${formatIstDate(event.startsAt)} · ${formatIstTime(event.startsAt)} IST (${event.hijriLabel})`,
    `Venue: ${wedding.venue.name}, ${wedding.venue.city}`,
    `Directions: ${wedding.venue.mapsUrl}`,
    "End time is not specified; your calendar app may assign a default duration.",
  ];
  if (siteUrl) {
    parts.push(`Invitation: ${siteUrl}`);
  }
  return parts.join("\n");
}

function buildVEventLines(
  event: WeddingEvent,
  dtStampUtc: string,
  siteUrl?: string,
): string[] {
  const location = `${wedding.venue.name}, ${wedding.venue.city}`;
  const description = buildEventDescription(event, siteUrl);

  // DTSTART only; intentionally omit DTEND when event.endsAt is null.
  return [
    "BEGIN:VEVENT",
    `UID:${event.id}-mombatti-wedding@pages.dev`,
    `DTSTAMP:${dtStampUtc}`,
    `DTSTART:${toIcsUtc(event.startsAt)}`,
    `SUMMARY:${escapeIcsText(buildEventSummary(event))}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `URL:${wedding.venue.mapsUrl}`,
    "END:VEVENT",
  ];
}

export function buildEventIcs(
  event: WeddingEvent,
  options: { nowMs?: number; siteUrl?: string } = {},
): string {
  const dtStampUtc = formatUtcTimestampFromMs(options.nowMs ?? Date.now());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mohammed WEDS Fatema//Living Invitation//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...buildVEventLines(event, dtStampUtc, options.siteUrl),
    "END:VCALENDAR",
  ];
  return `${lines.join("\r\n")}\r\n`;
}

export function buildAllEventsIcs(
  options: { nowMs?: number; siteUrl?: string } = {},
): string {
  const dtStampUtc = formatUtcTimestampFromMs(options.nowMs ?? Date.now());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mohammed WEDS Fatema//Living Invitation//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...wedding.events.flatMap((event) =>
      buildVEventLines(event, dtStampUtc, options.siteUrl),
    ),
    "END:VCALENDAR",
  ];
  return `${lines.join("\r\n")}\r\n`;
}

/**
 * Builds a Google Calendar template link.
 * Google's TEMPLATE endpoint requires a start/end range; per D5, uses a 1-hour
 * technical placeholder when end-time is unconfirmed and discloses it in details.
 */
export function buildGoogleCalendarUrl(
  event: WeddingEvent,
  siteUrl?: string,
): string {
  const startMs = parseIstIso(event.startsAt);
  const endMs =
    startMs + wedding.defaults.googleCalendarFallbackDurationMinutes * 60_000;
  const dates = `${formatUtcTimestampFromMs(startMs)}/${formatUtcTimestampFromMs(endMs)}`;

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: buildEventSummary(event),
    dates,
    location: `${wedding.venue.name}, ${wedding.venue.city}`,
    details: [
      `${formatIstDate(event.startsAt)} · ${formatIstTime(event.startsAt)} IST (${event.hijriLabel})`,
      `Directions: ${wedding.venue.mapsUrl}`,
      "Note: End time is not specified; 1-hour calendar placeholder applied.",
      ...(siteUrl ? [`Invitation: ${siteUrl}`] : []),
    ].join("\n"),
    ctz: wedding.timeZone,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadIcsFile(filename: string, content: string): void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
