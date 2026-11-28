import { wedding } from "../data/wedding";
import { formatIstDate, formatIstTime, formatIstWeekday } from "../lib/time";

export function Programme() {
  return (
    <section
      id="programme"
      aria-labelledby="programme-heading"
      className="mx-auto max-w-[1100px] px-4 py-8"
    >
      <h2
        id="programme-heading"
        className="text-center font-heading text-3xl italic text-[var(--ruby-800)]"
      >
        {wedding.copy.programmeTitle}
      </h2>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {wedding.events.map((event) => (
          <article
            key={event.id}
            className="rounded border border-[var(--gold-500)] bg-[var(--parchment-200)] p-5"
          >
            {event.ribbon ? (
              <span className="inline-block rounded bg-[var(--ruby-800)] px-2.5 py-0.5 text-xs font-semibold tracking-wide uppercase text-[var(--parchment-100)]">
                {event.ribbon}
              </span>
            ) : null}
            <h3 className="mt-2 font-heading text-2xl italic text-[var(--ruby-900)]">
              {event.name}
            </h3>
            <p className="mt-1 text-base text-[var(--ink)]">
              {formatIstWeekday(event.startsAt)}, {formatIstDate(event.startsAt)}
            </p>
            <p className="text-sm text-[var(--muted-ink)]">{event.hijriLabel}</p>
            <p className="mt-2 font-medium text-[var(--ruby-800)]">
              {formatIstTime(event.startsAt)} IST
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
