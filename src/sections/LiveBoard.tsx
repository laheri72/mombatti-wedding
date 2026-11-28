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
      className="scene-ruby px-4 py-12 text-center text-[var(--parchment-100)] sm:px-8 sm:py-16"
    >
      <div className="mx-auto max-w-[920px]">
        <h2
          id="wishes-heading"
          className="font-heading text-3xl italic text-[var(--gold-100)] sm:text-4xl"
        >
          Blessings &amp; Attendance
        </h2>
        <p className="mt-1 text-xs font-medium tracking-wider uppercase text-[var(--gold-300)]">
          {wedding.copy.boardRefreshNote}
        </p>
        <Flourish className="mb-6" />

        {showCounters ? (
          <div className="mb-10 grid grid-cols-2 gap-4 border-y border-[var(--gold-500)]/40 py-6 sm:grid-cols-3 lg:grid-cols-5">
            <div className="px-2 py-1">
              <p className="font-display text-3xl font-semibold text-[var(--gold-100)]">
                {counters.householdsYes}
              </p>
              <p className="mt-1 text-xs font-semibold tracking-wider uppercase text-[var(--parchment-200)]">
                Families Yes
              </p>
            </div>
            <div className="px-2 py-1">
              <p className="font-display text-3xl font-semibold text-[var(--gold-100)]">
                {counters.guestsYes}
              </p>
              <p className="mt-1 text-xs font-semibold tracking-wider uppercase text-[var(--parchment-200)]">
                Guests Confirmed
              </p>
            </div>
            {wedding.events.map((ev) => (
              <div key={ev.id} className="px-2 py-1">
                <p className="font-display text-3xl font-semibold text-[var(--gold-100)]">
                  {counters.events[ev.id]}
                </p>
                <p className="mt-1 text-xs font-medium text-[var(--parchment-200)]">{ev.name}</p>
              </div>
            ))}
          </div>
        ) : null}

        {showWall ? (
          wall.length > 0 ? (
            <div className="grid gap-6 text-left sm:grid-cols-2 lg:grid-cols-3">
              {wall.map((wish, idx) => (
                <article
                  key={`${wish.name}-${wish.at}-${idx}`}
                  className="flex flex-col justify-between border-t border-[var(--gold-500)]/50 pt-4"
                >
                  <p className="text-base leading-relaxed text-[var(--parchment-100)]">
                    “{wish.message}”
                  </p>
                  <footer className="mt-3 flex items-center gap-2 text-sm font-semibold text-[var(--gold-100)]">
                    <Gem size={12} />
                    <span>{wish.name}</span>
                    {wish.city ? (
                      <span className="font-normal text-[var(--parchment-200)]">· {wish.city}</span>
                    ) : null}
                  </footer>
                </article>
              ))}
            </div>
          ) : (
            <p className="mx-auto max-w-md py-4 text-base text-[var(--gold-100)]">
              {wedding.copy.wishesEmpty}
            </p>
          )
        ) : null}
      </div>
    </section>
  );
}
