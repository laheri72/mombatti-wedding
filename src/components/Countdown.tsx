import { wedding } from "../data/wedding";
import { formatIstDate, formatIstTime, formatIstWeekday } from "../lib/time";

const STATIC_UNITS = [
  { label: "Days", value: "—" },
  { label: "Hours", value: "—" },
  { label: "Mins", value: "—" },
  { label: "Secs", value: "—" },
] as const;

/**
 * Static M3 countdown tiles; live 1-second IST ticker is wired in M4.
 */
export function Countdown() {
  const staticSummary = `Wedding on ${formatIstWeekday(wedding.mainDateIso)}, ${formatIstDate(wedding.mainDateIso)} at ${formatIstTime(wedding.mainDateIso)} IST`;

  return (
    <div className="mx-auto mt-3 max-w-md sm:mt-4" role="region" aria-label={staticSummary}>
      <span className="sr-only">{staticSummary}</span>
      <div
        aria-hidden="true"
        className="grid grid-cols-4 gap-2 sm:gap-3"
      >
        {STATIC_UNITS.map((unit) => (
          <div
            key={unit.label}
            className="rounded-md border border-[var(--gold-500)] bg-[var(--ruby-900)] px-2 py-2 text-center shadow-sm"
          >
            <div className="font-display text-lg font-semibold text-[var(--parchment-100)] sm:text-2xl">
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
