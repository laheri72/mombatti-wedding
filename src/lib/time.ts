import { wedding } from "../data/wedding";

export type PageState =
  | "before"
  | "day1"
  | "day2-pre"
  | "wedding-day"
  | "after-event";

export type EventPhase = "upcoming" | "started" | "past";

const IST_TIME_ZONE = wedding.timeZone;
const IST_LOCALE = "en-IN";

export function parseIstIso(isoString: string): number {
  const ms = Date.parse(isoString);
  if (!Number.isFinite(ms)) {
    throw new Error(`Invalid ISO timestamp: ${isoString}`);
  }
  return ms;
}

export function formatIstDate(isoString: string): string {
  const ms = parseIstIso(isoString);
  return new Intl.DateTimeFormat(IST_LOCALE, {
    timeZone: IST_TIME_ZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(ms);
}

export function formatIstWeekday(isoString: string): string {
  const ms = parseIstIso(isoString);
  return new Intl.DateTimeFormat(IST_LOCALE, {
    timeZone: IST_TIME_ZONE,
    weekday: "long",
  }).format(ms);
}

export function formatIstTime(isoString: string): string {
  const ms = parseIstIso(isoString);
  return new Intl.DateTimeFormat(IST_LOCALE, {
    timeZone: IST_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(ms)
    .toUpperCase();
}

export function getIstDateKey(ms: number): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(ms);

  const year = parts.find((p) => p.type === "year")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  const day = parts.find((p) => p.type === "day")?.value ?? "";
  return `${year}-${month}-${day}`;
}

export function getWeddingPageState(nowMs = Date.now()): PageState {
  if (nowMs >= parseIstIso(wedding.afterEventModeAt)) {
    return "after-event";
  }
  if (nowMs >= parseIstIso(wedding.mainDateIso)) {
    return "wedding-day";
  }
  if (nowMs >= parseIstIso(wedding.day2StartAt)) {
    return "day2-pre";
  }
  if (nowMs >= parseIstIso(wedding.day1StartAt)) {
    return "day1";
  }
  return "before";
}

export function getEventPhase(startsAt: string, nowMs = Date.now()): EventPhase {
  const startMs = parseIstIso(startsAt);
  if (nowMs < startMs) {
    return "upcoming";
  }
  const eventDay = getIstDateKey(startMs);
  const currentDay = getIstDateKey(nowMs);
  if (currentDay > eventDay) {
    return "past";
  }
  return "started";
}
