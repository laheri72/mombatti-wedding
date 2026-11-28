import { wedding } from "../data/wedding";

export function Couple() {
  return (
    <section
      id="couple"
      aria-labelledby="couple-heading"
      className="mx-auto max-w-[680px] px-4 py-8 text-center"
    >
      <h2 id="couple-heading" className="font-heading text-2xl italic text-[var(--ruby-800)]">
        {wedding.groom.name}
      </h2>
      <p className="mt-1 text-base text-[var(--muted-ink)]">{wedding.groom.father}</p>
      <p className="my-2 font-heading text-lg italic text-[var(--ruby-700)]">
        {wedding.coupleOrnament}
      </p>
      <p className="font-heading text-2xl italic text-[var(--ruby-800)]">{wedding.bride.name}</p>
      <p className="mt-1 text-base text-[var(--muted-ink)]">{wedding.bride.father}</p>
    </section>
  );
}
