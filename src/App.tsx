import { Suspense, lazy, useEffect, useState } from "react";
import { LazyMotion, domAnimation } from "motion/react";
import { StickyNav } from "./components/StickyNav";
import { detectMotionTier, subscribeMotionTier, type MotionTier } from "./lib/motionTier";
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

  useEffect(() => subscribeMotionTier(setMotionTier), []);

  return (
    <LazyMotion features={domAnimation} strict>
      <div className="min-h-viewport bg-[var(--parchment-100)] text-[var(--ink)]">
        <EnvelopeIntro motionTier={motionTier} />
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
            <RSVP />
          </Suspense>
          <LiveBoard />
        </main>
        <Footer />
      </div>
    </LazyMotion>
  );
}

export default App;
