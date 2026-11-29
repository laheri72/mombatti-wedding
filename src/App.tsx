import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { LazyMotion, domAnimation } from "motion/react";
import { GoldDustCanvas } from "./components/GoldDustCanvas";
import { ScrollProgressThread } from "./components/MotionFrame";
import { wedding } from "./data/wedding";
import { detectMotionTier, subscribeMotionTier, type MotionTier } from "./lib/motionTier";
import { useWeddingStats } from "./lib/statsStore";
import { Couple } from "./sections/Couple";
import { EnvelopeIntro } from "./sections/EnvelopeIntro";
import { Footer } from "./sections/Footer";
import { Hero } from "./sections/Hero";
import { Invitation } from "./sections/Invitation";
import { Programme } from "./sections/Programme";
import { Venue } from "./sections/Venue";

const RSVP = lazy(() => import("./sections/RSVP"));
const Admin = lazy(() => import("./pages/Admin"));

function isAdminPath(): boolean {
  if (typeof window === "undefined") return false;
  return /^\/admin\/?$/i.test(window.location.pathname);
}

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
  const [mountRsvp, setMountRsvp] = useState<boolean>(() => hasTokenOrRsvpHash());
  const rsvpSentinelRef = useRef<HTMLDivElement | null>(null);
  const adminRoute = isAdminPath();
  const { stats, refresh } = useWeddingStats(false);

  useEffect(() => subscribeMotionTier(setMotionTier), []);

  // Defer loading the RSVP chunk until the user scrolls near #rsvp, clicks #rsvp, or browser is idle
  useEffect(() => {
    if (adminRoute || mountRsvp) return;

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
  }, [adminRoute, mountRsvp]);

  const handleIntroDismissed = useCallback(() => {
    setIntroDismissed(true);
  }, []);

  if (adminRoute) {
    return (
      <Suspense
        fallback={
          <div className="min-h-viewport bg-[var(--parchment-100)] p-8 text-center text-[var(--ruby-900)]">
            Loading host console…
          </div>
        }
      >
        <Admin />
      </Suspense>
    );
  }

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
        <main className="relative z-10">
          <Hero motionTier={motionTier} />
          <div
            aria-hidden="true"
            className="h-1.5 border-y border-[var(--gold-500)]/50 bg-[var(--ruby-scene)]"
          />
          <Invitation motionTier={motionTier} />
          <Couple motionTier={motionTier} />
          <Programme motionTier={motionTier} />
          <Venue motionTier={motionTier} />
          <div ref={rsvpSentinelRef}>
            {mountRsvp ? (
              <Suspense
                fallback={
                  <section
                    id="rsvp"
                    className="bg-[var(--parchment-card)] px-4 py-14 text-center text-[var(--ruby-900)]"
                  >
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
                className="bg-[var(--parchment-card)] px-4 py-14 text-center text-[var(--ink)] sm:px-6 sm:py-18"
              >
                <div className="mx-auto max-w-[600px]">
                  <p className="font-display text-xs font-semibold tracking-[0.2em] uppercase text-[var(--ruby-800)]">
                    {wedding.copy.rsvpCta}
                  </p>
                  <h2
                    id="rsvp-heading"
                    className="mt-2 font-heading text-3xl font-semibold italic text-[var(--ruby-900)] sm:text-4xl"
                  >
                    {wedding.copy.rsvpHeading}
                  </h2>
                </div>
              </section>
            )}
          </div>
        </main>
        <Footer />
      </div>
    </LazyMotion>
  );
}
