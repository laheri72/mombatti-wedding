import { Flourish } from "../components/Flourish";
import { wedding } from "../data/wedding";

/**
 * Static M3 counters and moderated wishes wall shell; hydrated from /api/stats in M5.
 */
export function LiveBoard() {
  return (
    <section
      id="wishes"
      aria-labelledby="wishes-heading"
      className="mx-auto max-w-[920px] px-3 py-8 text-center sm:px-6 sm:py-12"
    >
      <h2
        id="wishes-heading"
        className="font-heading text-3xl italic text-[var(--ruby-900)] sm:text-4xl"
      >
        Blessings &amp; Attendance
      </h2>
      <p className="mt-1 text-xs font-medium tracking-wider uppercase text-[var(--muted-ink)]">
        {wedding.copy.boardRefreshNote}
      </p>
      <Flourish className="mb-6" />

      <div className="rounded-lg border border-[var(--gold-500)] bg-[var(--parchment-200)] px-5 py-6">
        <p className="text-base text-[var(--muted-ink)]">{wedding.copy.wishesEmpty}</p>
      </div>
    </section>
  );
}
