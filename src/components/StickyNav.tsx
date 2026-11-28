import { useEffect, useState } from "react";
import { wedding } from "../data/wedding";
import { LinkButton } from "./Button";

export function StickyNav() {
  const [showFloatingRsvp, setShowFloatingRsvp] = useState(false);

  useEffect(() => {
    const heroEl = document.getElementById("top");
    const rsvpEl = document.getElementById("rsvp");
    if (!heroEl || !rsvpEl || typeof IntersectionObserver === "undefined") {
      return;
    }

    let heroVisible = true;
    let rsvpVisible = false;

    const update = () => {
      setShowFloatingRsvp(!heroVisible && !rsvpVisible);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === heroEl) heroVisible = entry.isIntersecting;
          if (entry.target === rsvpEl) rsvpVisible = entry.isIntersecting;
        }
        update();
      },
      { threshold: 0.1 },
    );

    observer.observe(heroEl);
    observer.observe(rsvpEl);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <nav
        aria-label="Section navigation"
        className="sticky top-0 z-30 border-b border-[var(--gold-500)]/50 bg-[var(--ruby-950)]/95 px-4 py-2 text-[var(--parchment-100)] backdrop-blur-sm"
      >
        <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-3">
          <a
            href="#top"
            className="inline-flex min-h-12 items-center font-display text-sm font-semibold tracking-[0.22em] text-[var(--gold-100)]"
          >
            {wedding.monogram}
          </a>
          <div className="flex items-center gap-1 sm:gap-3">
            <a
              href="#programme"
              className="inline-flex min-h-12 items-center px-2.5 text-sm font-medium text-[var(--parchment-100)] hover:text-[var(--gold-300)]"
            >
              Programme
            </a>
            <a
              href="#venue"
              className="inline-flex min-h-12 items-center px-2.5 text-sm font-medium text-[var(--parchment-100)] hover:text-[var(--gold-300)]"
            >
              Venue
            </a>
            <a
              href="#rsvp"
              className="inline-flex min-h-12 items-center rounded border border-[var(--gold-500)] bg-[var(--ruby-800)] px-3.5 text-sm font-semibold text-[var(--parchment-100)] hover:bg-[var(--ruby-700)]"
            >
              RSVP
            </a>
          </div>
        </div>
      </nav>

      {showFloatingRsvp ? (
        <div className="safe-bottom pointer-events-none fixed right-4 bottom-0 z-30 md:hidden">
          <LinkButton href="#rsvp" variant="primary" className="pointer-events-auto rounded-full shadow-lg">
            RSVP
          </LinkButton>
        </div>
      ) : null}
    </>
  );
}
