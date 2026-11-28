import { wedding } from "../data/wedding";
import { getCountdownParts, useSharedNow } from "../lib/countdown";
import {
  formatIstDate,
  formatIstTime,
  formatIstWeekday,
  getWeddingPageState,
} from "../lib/time";

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function Countdown() {
  const nowMs = useSharedNow();
  const pageState = getWeddingPageState(nowMs);
  const parts = getCountdownParts(wedding.mainDateIso, nowMs);

  const staticSummary = `Wedding on ${formatIstWeekday(wedding.mainDateIso)}, ${formatIstDate(wedding.mainDateIso)} at ${formatIstTime(wedding.mainDateIso)} IST`;

  if (pageState === "after-event") {
    return (
      <div
        className="mx-auto mt-3 max-w-md rounded-md border border-[var(--gold-500)] bg-[var(--ruby-900)] px-4 py-3 text-center text-[var(--parchment-100)] shadow-sm sm:mt-4"
        role="region"
        aria-label={wedding.copy.afterEvent}
      >
        <p className="font-heading text-xl italic text-[var(--gold-100)]">
          {wedding.copy.afterEvent}
        </p>
      </div>
    );
  }

  if (pageState === "wedding-day" || parts.isReached) {
    return (
      <div
        className="mx-auto mt-3 max-w-md rounded-md border border-[var(--gold-500)] bg-[var(--ruby-900)] px-4 py-3 text-center text-[var(--parchment-100)] shadow-sm sm:mt-4"
        role="region"
        aria-label={staticSummary}
      >
        <p className="font-display text-xs tracking-[0.2em] uppercase text-[var(--gold-300)]">
          Wedding Day · Inshallah
        </p>
        <p className="mt-0.5 font-heading text-xl italic text-[var(--parchment-100)]">
          Happening today — {formatIstTime(wedding.mainDateIso)} IST
        </p>
      </div>
    );
  }

  const units = [
    { label: "Days", value: String(parts.days) },
    { label: "Hours", value: pad2(parts.hours) },
    { label: "Mins", value: pad2(parts.minutes) },
    { label: "Secs", value: pad2(parts.seconds) },
  ] as const;

  return (
    <div className="mx-auto mt-3 max-w-md sm:mt-4" role="region" aria-label={staticSummary}>
      <span className="sr-only">{staticSummary}</span>
      <div aria-hidden="true" className="grid grid-cols-4 gap-2 sm:gap-3">
        {units.map((unit) => (
          <div
            key={unit.label}
            className="rounded-md border border-[var(--gold-500)] bg-[var(--ruby-900)] px-2 py-2 text-center shadow-sm"
          >
            <div className="font-display text-lg font-semibold tabular-nums text-[var(--parchment-100)] sm:text-2xl">
              {unit.value}
            </div>
            <div className="mt-0.5 text-xs font-medium tracking-wider uppercase text-[var(--gold-100)]">
              {unit.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
