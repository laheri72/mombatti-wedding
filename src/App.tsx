import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { LazyMotion, domAnimation } from "motion/react";
import { GoldDustCanvas } from "./components/GoldDustCanvas";
import { ScrollProgressThread } from "./components/MotionFrame";
import { StickyNav } from "./components/StickyNav";
import { wedding } from "./data/wedding";
import { detectMotionTier, subscribeMotionTier, type MotionTier } from "./lib/motionTier";
import { useWeddingStats } from "./lib/statsStore";
import { EnvelopeIntro } from "./sections/EnvelopeIntro";
import { Hero } from "./sections/Hero";
import { Invitation } from "./sections/Invitation";
import { GroomMessage } from "./sections/GroomMessage";
import { Couple } from "./sections/Couple";
import { Programme } from "./sections/Programme";
import { Venue } from "./sections/Venue";
import { LiveBoard } from "./sections/LiveBoard";
import { Footer } from "./sections/Footer";

const RSVP = lazy(() => import("./sections/RSVP"));

function hasTokenOrRsvpHash(): boolean {
  if (typeof window === "undefined") return false;
  return (
    new URLSearchParams(window.location.search).has("g") ||
    window.location.hash === "#rsvp"
  );
}

function readIntroAlreadyOpened(tier: MotionTier): boolean {
  if (tier === "static" || typeof window === "undefined") return true;
  try {
    return window.sessionStorage.getItem("mwf_intro_opened") === "1";
  } catch {
    return false;
  }
}

export function App() {
  const [motionTier, setMotionTier] = useState<MotionTier>(() => detectMotionTier());
  const [introDismissed, setIntroDismissed] = useState<boolean>(() =>
    readIntroAlreadyOpened(detectMotionTier()),
  );
  const [boardInView, setBoardInView] = useState(false);
  const [mountRsvp, setMountRsvp] = useState<boolean>(() => hasTokenOrRsvpHash());
  const rsvpSentinelRef = useRef<HTMLDivElement | null>(null);
  const { stats, refresh } = useWeddingStats(boardInView);

  useEffect(() => subscribeMotionTier(setMotionTier), []);

  // Defer loading the RSVP/Zod chunk until the user scrolls near #rsvp, clicks #rsvp, or browser is idle
  useEffect(() => {
    if (mountRsvp) return;

    const onHash = () => {
      if (window.location.hash === "#rsvp") setMountRsvp(true);
    };
    window.addEventListener("hashchange", onHash);

    const idleTimer = window.setTimeout(() => setMountRsvp(true), 1200);

    const el = rsvpSentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setMountRsvp(true);
      return () => {
        window.clearTimeout(idleTimer);
        window.removeEventListener("hashchange", onHash);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setMountRsvp(true);
          observer.disconnect();
        }
      },
      { rootMargin: "500px 0px" },
    );
    observer.observe(el);

    return () => {
      window.clearTimeout(idleTimer);
      window.removeEventListener("hashchange", onHash);
      observer.disconnect();
    };
  }, [mountRsvp]);

  const handleBoardVisibility = useCallback((visible: boolean) => {
    setBoardInView(visible);
  }, []);

  const handleIntroDismissed = useCallback(() => {
    setIntroDismissed(true);
  }, []);

  return (
    <LazyMotion features={domAnimation} strict>
      <div className="min-h-viewport bg-[var(--parchment-100)] text-[var(--ink)]">
        <ScrollProgressThread motionTier={motionTier} />
        {introDismissed ? <GoldDustCanvas motionTier={motionTier} /> : null}
        <EnvelopeIntro motionTier={motionTier} onDismissed={handleIntroDismissed} />
        {stats.config.banner ? (
          <div
            role="status"
            className="border-b border-[var(--gold-500)] bg-[var(--gold-100)] px-4 py-2 text-center text-sm font-medium text-[var(--ruby-900)]"
          >
            {stats.config.banner}
          </div>
        ) : null}
        <StickyNav />
        <main className="relative z-10">
          <Hero motionTier={motionTier} />
          <Invitation motionTier={motionTier} />
          <GroomMessage motionTier={motionTier} />
          <Couple motionTier={motionTier} />
          <Programme motionTier={motionTier} />
          <Venue motionTier={motionTier} />
          <div ref={rsvpSentinelRef}>
            {mountRsvp ? (
              <Suspense
                fallback={
                  <section id="rsvp" className="bg-ruby-tessellation px-4 py-12 text-center text-[var(--parchment-100)]">
                    Loading RSVP…
                  </section>
                }
              >
                <RSVP config={stats.config} motionTier={motionTier} onRsvpConfirmed={refresh} />
              </Suspense>
            ) : (
              <section
                id="rsvp"
                aria-labelledby="rsvp-heading"
                className="bg-ruby-tessellation px-3 py-10 text-[var(--parchment-100)] sm:px-6 sm:py-14"
              >
                <div className="mx-auto max-w-[680px] rounded-lg border-2 border-[var(--gold-500)] bg-[var(--parchment-100)] p-6 text-center text-[var(--ink)] shadow-xl sm:p-8">
                  <p className="font-display text-xs font-semibold tracking-[0.2em] uppercase text-[var(--ruby-800)]">
                    {wedding.copy.rsvpCta}
                  </p>
                  <h2
                    id="rsvp-heading"
                    className="mt-2 font-heading text-3xl font-semibold italic text-[var(--ruby-900)] sm:text-4xl"
                  >
                    {wedding.copy.rsvpHeading}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setMountRsvp(true)}
                    className="mt-5 inline-flex min-h-12 cursor-pointer items-center justify-center rounded-md border border-[var(--gold-500)] bg-[var(--ruby-800)] px-6 py-2.5 text-sm font-semibold text-[var(--parchment-100)]"
                  >
                    Open RSVP Form
                  </button>
                </div>
              </section>
            )}
          </div>
          <LiveBoard stats={stats} onVisibilityChange={handleBoardVisibility} />
        </main>
        <Footer />
      </div>
    </LazyMotion>
  );
}

export default App;
