import { wedding } from "../data/wedding";

export function Venue() {
  return (
    <section
      id="venue"
      aria-labelledby="venue-heading"
      className="mx-auto max-w-[680px] px-4 py-8 text-center"
    >
      <h2 id="venue-heading" className="font-heading text-3xl italic text-[var(--ruby-800)]">
        {wedding.venue.name}, {wedding.venue.city}
      </h2>
      {wedding.venue.address ? (
        <p className="mt-2 text-base text-[var(--ink)]">{wedding.venue.address}</p>
      ) : null}
      {wedding.venue.entranceNote ? (
        <p className="mt-1 text-sm text-[var(--muted-ink)]">{wedding.venue.entranceNote}</p>
      ) : null}
      <div className="mt-4">
        <a
          href={wedding.venue.mapsUrl ?? wedding.venue.mapsSearchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center rounded border border-[var(--gold-600)] bg-[var(--parchment-200)] px-5 py-2 text-sm font-medium text-[var(--ruby-800)]"
        >
          Open in Maps
        </a>
      </div>
    </section>
  );
}
