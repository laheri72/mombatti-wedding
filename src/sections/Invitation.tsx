import { wedding } from "../data/wedding";

export function Invitation() {
  return (
    <section
      id="invitation"
      aria-labelledby="invitation-heading"
      className="mx-auto max-w-[680px] px-4 py-8"
    >
      <div className="rounded border border-[var(--gold-500)] bg-[var(--parchment-200)] p-6 text-center">
        <h2 id="invitation-heading" className="font-heading text-2xl italic text-[var(--ruby-800)]">
          Invitation
        </h2>
        <p className="mt-3 text-base text-[var(--ink)]">{wedding.nikahWording}</p>
        <p className="mt-2 text-sm text-[var(--muted-ink)]">
          Original-script artwork placeholder — crops extracted in M3.
        </p>
      </div>
    </section>
  );
}
