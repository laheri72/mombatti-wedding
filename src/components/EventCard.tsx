import { wedding, type WeddingEvent } from "../data/wedding";
import {
  buildEventIcs,
  buildGoogleCalendarUrl,
  downloadIcsFile,
} from "../lib/calendar";
import { useSharedNow } from "../lib/countdown";
import {
  formatIstDate,
  formatIstTime,
  formatIstWeekday,
  getEventPhase,
} from "../lib/time";
import { Button, LinkButton } from "./Button";
import { Gem } from "./Gem";

const PHASE_LABELS = {
  upcoming: "Upcoming",
  started: "Started",
  past: "Past",
} as const;

interface EventCardProps {
  event: WeddingEvent;
}

export function EventCard({ event }: EventCardProps) {
  const nowMs = useSharedNow();
  const phase = getEventPhase(event.startsAt, nowMs);
  const isMain = Boolean(event.isMainEvent);
  const siteUrl = typeof window !== "undefined" ? window.location.origin : undefined;

  function handleDownloadIcs() {
    const ics = buildEventIcs(event, { nowMs, siteUrl });
    downloadIcsFile(`${event.id}-${event.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`, ics);
  }

  return (
    <article
      className={`relative flex h-full flex-col justify-between rounded-lg border p-5 shadow-sm sm:p-6 ${
        isMain
          ? "border-2 border-[var(--gold-600)] bg-[var(--parchment-card)] shadow-md"
          : "border-[var(--gold-500)] bg-[var(--parchment-100)]"
      }`}
    >
      <div
        className="absolute top-4 bottom-4 left-0 w-1 rounded-r bg-[var(--gold-600)]"
        aria-hidden="true"
      />
      <div className="pl-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {event.ribbon ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ruby-800)] px-3 py-1 text-xs font-semibold tracking-wider uppercase text-[var(--parchment-100)]">
              <Gem size={12} />
              {event.ribbon}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wider uppercase text-[var(--ruby-800)]">
              <Gem size={12} />
              Function
            </span>
          )}
          <span className="inline-flex items-center rounded-full border border-[var(--gold-500)] bg-[var(--parchment-200)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink)]">
            {PHASE_LABELS[phase]}
          </span>
        </div>

        <h3 className="mt-3 font-heading text-2xl font-semibold italic text-[var(--ruby-900)] sm:text-3xl">
          {event.name}
        </h3>

        <dl className="mt-3 space-y-1 text-base text-[var(--ink)]">
          <div>
            <dt className="sr-only">Date</dt>
            <dd className="font-semibold text-[var(--ruby-800)]">
              {formatIstWeekday(event.startsAt)}, {formatIstDate(event.startsAt)}
            </dd>
          </div>
          <div>
            <dt className="sr-only">Hijri date</dt>
            <dd className="text-sm text-[var(--muted-ink)]">{event.hijriLabel}</dd>
          </div>
          <div>
            <dt className="sr-only">Start time</dt>
            <dd className="pt-1 font-display text-base font-semibold tracking-wide text-[var(--ruby-900)]">
              {formatIstTime(event.startsAt)} IST
            </dd>
          </div>
          <div>
            <dt className="sr-only">Venue</dt>
            <dd className="text-sm font-medium text-[var(--ink)]">
              {wedding.venue.name}, {wedding.venue.city}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex flex-wrap gap-2 pl-2">
        <Button
          variant="secondary"
          onClick={handleDownloadIcs}
          aria-label={`Download .ics calendar file for ${event.name}`}
          className="flex-1 px-3 text-xs sm:text-sm"
        >
          Add (.ics)
        </Button>
        <LinkButton
          href={buildGoogleCalendarUrl(event, siteUrl)}
          target="_blank"
          rel="noopener noreferrer"
          variant="primary"
          aria-label={`Add ${event.name} to Google Calendar`}
          className="flex-1 px-3 text-xs sm:text-sm"
        >
          Google Cal
        </LinkButton>
      </div>
    </article>
  );
}
