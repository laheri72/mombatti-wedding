import { wedding } from "../data/wedding";

export function LiveBoard() {
  return (
    <section
      id="wishes"
      aria-labelledby="wishes-heading"
      className="mx-auto max-w-[1100px] px-4 py-8 text-center"
    >
      <h2 id="wishes-heading" className="font-heading text-2xl italic text-[var(--ruby-800)]">
        {wedding.copy.boardRefreshNote}
      </h2>
      <p className="mt-2 text-base text-[var(--muted-ink)]">{wedding.copy.wishesEmpty}</p>
    </section>
  );
}
