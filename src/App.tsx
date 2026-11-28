import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { LazyMotion, domAnimation } from "motion/react";
import { StickyNav } from "./components/StickyNav";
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

export function App() {
  const [motionTier, setMotionTier] = useState<MotionTier>(() => detectMotionTier());
  const [boardInView, setBoardInView] = useState(false);
  const { stats, refresh } = useWeddingStats(boardInView);

  useEffect(() => subscribeMotionTier(setMotionTier), []);

  const handleBoardVisibility = useCallback((visible: boolean) => {
    setBoardInView(visible);
  }, []);

  return (
    <LazyMotion features={domAnimation} strict>
      <div className="min-h-viewport bg-[var(--parchment-100)] text-[var(--ink)]">
        <EnvelopeIntro motionTier={motionTier} />
        {stats.config.banner ? (
          <div
            role="status"
            className="border-b border-[var(--gold-500)] bg-[var(--gold-100)] px-4 py-2 text-center text-sm font-medium text-[var(--ruby-900)]"
          >
            {stats.config.banner}
          </div>
        ) : null}
        <StickyNav />
        <main>
          <Hero />
          <Invitation />
          <GroomMessage />
          <Couple />
          <Programme />
          <Venue />
          <Suspense
            fallback={
              <section id="rsvp" className="px-4 py-10 text-center text-base">
                Loading RSVP...
              </section>
            }
          >
            <RSVP config={stats.config} onRsvpConfirmed={refresh} />
          </Suspense>
          <LiveBoard stats={stats} onVisibilityChange={handleBoardVisibility} />
        </main>
        <Footer />
      </div>
    </LazyMotion>
  );
}

export default App;
