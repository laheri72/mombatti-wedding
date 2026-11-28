import { wedding } from "../data/wedding";

export default function RSVP() {
  return (
    <section
      id="rsvp"
      aria-labelledby="rsvp-heading"
      className="bg-[var(--ruby-900)] px-4 py-10 text-[var(--parchment-100)]"
    >
      <div className="mx-auto max-w-[680px] rounded border border-[var(--gold-500)] bg-[var(--parchment-100)] p-6 text-[var(--ink)]">
        <h2 id="rsvp-heading" className="font-heading text-3xl italic text-[var(--ruby-800)]">
          {wedding.copy.rsvpHeading}
        </h2>
        <p className="mt-2 text-base text-[var(--muted-ink)]">{wedding.copy.rsvpCta}</p>
      </div>
    </section>
  );
}
