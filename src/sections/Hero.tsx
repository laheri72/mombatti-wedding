import { wedding } from "../data/wedding";
import { formatIstDate, formatIstTime, formatIstWeekday } from "../lib/time";

export function Hero() {
  return (
    <header
      id="top"
      data-section="hero"
      className="mx-auto max-w-[1100px] px-4 py-12 text-center"
    >
      <p className="font-display text-xs tracking-[0.24em] uppercase text-[var(--ruby-800)]">
        {wedding.mainHijriDate}
      </p>
      <h1 className="mt-3 font-heading text-4xl italic text-[var(--ruby-900)] sm:text-5xl">
        {wedding.copy.heroTitle}
      </h1>
      <p className="mt-3 font-display text-sm tracking-[0.16em] uppercase text-[var(--ink)]">
        {formatIstWeekday(wedding.mainDateIso)} · {formatIstDate(wedding.mainDateIso)} ·{" "}
        {formatIstTime(wedding.mainDateIso)} IST
      </p>
      <p className="mt-1 text-base text-[var(--muted-ink)]">
        {wedding.venue.name}, {wedding.venue.city}
      </p>
      <nav aria-label="Primary sections" className="mt-6 flex flex-wrap justify-center gap-3">
        <a
          href="#programme"
          className="inline-flex min-h-12 items-center rounded border border-[var(--gold-600)] bg-[var(--ruby-800)] px-5 py-2 text-sm font-medium text-[var(--parchment-100)]"
        >
          {wedding.copy.mainCta}
        </a>
        <a
          href="#venue"
          className="inline-flex min-h-12 items-center rounded border border-[var(--gold-600)] bg-[var(--parchment-200)] px-5 py-2 text-sm font-medium text-[var(--ruby-800)]"
        >
          {wedding.venue.name}
        </a>
        <a
          href="#rsvp"
          className="inline-flex min-h-12 items-center rounded border border-[var(--gold-600)] bg-[var(--parchment-200)] px-5 py-2 text-sm font-medium text-[var(--ruby-800)]"
        >
          RSVP
        </a>
      </nav>
    </header>
  );
}
