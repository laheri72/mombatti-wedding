import { useEffect, useRef } from "react";
import { Flourish } from "../components/Flourish";
import { Gem } from "../components/Gem";
import { wedding } from "../data/wedding";
import type { StatsResponse } from "../lib/api";

interface LiveBoardProps {
  stats: StatsResponse;
  onVisibilityChange: (visible: boolean) => void;
}

export function LiveBoard({ stats, onVisibilityChange }: LiveBoardProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { config, counters, wall } = stats;

  const showCounters = config.publicCounters && counters !== null;
  const showWall = config.wishesWallEnabled;
  const showSection = showCounters || showWall;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const isIntersecting = entries.some((entry) => entry.isIntersecting);
        onVisibilityChange(isIntersecting);
      },
      { rootMargin: "200px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [onVisibilityChange, showSection]);

  if (!showSection) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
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

      {showCounters ? (
        <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-lg border border-[var(--gold-500)] bg-[var(--parchment-card)] p-4">
            <p className="font-display text-2xl font-semibold text-[var(--ruby-900)]">
              {counters.householdsYes}
            </p>
            <p className="mt-1 text-xs font-semibold tracking-wider uppercase text-[var(--muted-ink)]">
              Families Yes
            </p>
          </div>
          <div className="rounded-lg border border-[var(--gold-500)] bg-[var(--parchment-card)] p-4">
            <p className="font-display text-2xl font-semibold text-[var(--ruby-900)]">
              {counters.guestsYes}
            </p>
            <p className="mt-1 text-xs font-semibold tracking-wider uppercase text-[var(--muted-ink)]">
              Guests Confirmed
            </p>
          </div>
          {wedding.events.map((ev) => (
            <div
              key={ev.id}
              className="rounded-lg border border-[var(--gold-300)] bg-[var(--parchment-200)] p-4"
            >
              <p className="font-display text-2xl font-semibold text-[var(--ruby-800)]">
                {counters.events[ev.id]}
              </p>
              <p className="mt-1 text-xs font-medium text-[var(--ink)]">{ev.name}</p>
            </div>
          ))}
        </div>
      ) : null}

      {showWall ? (
        wall.length > 0 ? (
          <div className="grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-3">
            {wall.map((wish, idx) => (
              <article
                key={`${wish.name}-${wish.at}-${idx}`}
                className="flex flex-col justify-between rounded-lg border border-[var(--gold-500)] bg-[var(--parchment-100)] p-5 shadow-sm"
              >
                <p className="text-base text-[var(--ink)]">“{wish.message}”</p>
                <footer className="mt-3 flex items-center gap-2 border-t border-[var(--gold-300)]/60 pt-2 text-sm font-semibold text-[var(--ruby-800)]">
                  <Gem size={12} />
                  <span>{wish.name}</span>
                  {wish.city ? (
                    <span className="font-normal text-[var(--muted-ink)]">· {wish.city}</span>
                  ) : null}
                </footer>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-[var(--gold-500)] bg-[var(--parchment-200)] px-5 py-6">
            <p className="text-base text-[var(--muted-ink)]">{wedding.copy.wishesEmpty}</p>
          </div>
        )
      ) : null}
    </section>
  );
}
