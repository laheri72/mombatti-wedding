import { wedding } from "../data/wedding";

export function Footer() {
  return (
    <footer
      id="end"
      className="safe-bottom bg-[var(--ruby-950)] px-4 py-8 text-center text-[var(--parchment-100)]"
    >
      <p className="font-display text-sm tracking-[0.2em] uppercase text-[var(--gold-300)]">
        {wedding.monogram}
      </p>
      <p className="mt-2 text-base">{wedding.familySignoff}</p>
      <a
        href="#top"
        className="mt-4 inline-flex min-h-12 items-center px-4 text-sm text-[var(--gold-300)] underline"
      >
        Back to top
      </a>
    </footer>
  );
}
