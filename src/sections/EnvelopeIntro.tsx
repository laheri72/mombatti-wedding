import { wedding } from "../data/wedding";
import type { MotionTier } from "../lib/motionTier";

interface EnvelopeIntroProps {
  motionTier: MotionTier;
}

export function EnvelopeIntro({ motionTier }: EnvelopeIntroProps) {
  return (
    <section
      aria-label={wedding.copy.envelopeCaption}
      data-section="envelope-intro"
      data-motion-tier={motionTier}
      className="border-b border-[var(--gold-300)] bg-[var(--ruby-900)] px-4 py-8 text-center text-[var(--parchment-100)]"
    >
      <p className="font-display text-xs tracking-[0.2em] uppercase text-[var(--gold-300)]">
        {wedding.monogram}
      </p>
      <p className="mt-2 font-heading text-xl italic">{wedding.copy.envelopeCaption}</p>
    </section>
  );
}
