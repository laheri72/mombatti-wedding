import { m } from "motion/react";
import { Flourish } from "../components/Flourish";
import { Gem } from "../components/Gem";
import { MotionFrame } from "../components/MotionFrame";
import { wedding } from "../data/wedding";
import type { MotionTier } from "../lib/motionTier";

interface GroomMessageProps {
  motionTier: MotionTier;
}

export function GroomMessage({ motionTier }: GroomMessageProps) {
  const isFull = motionTier === "full";

  return (
    <section
      id="message"
      aria-labelledby="message-heading"
      className="scene-ruby relative px-5 py-12 text-[var(--parchment-100)] sm:px-8 sm:py-16"
    >
      <MotionFrame motionTier={motionTier} className="mx-auto max-w-[660px] text-center">
        <div className="inline-flex items-center gap-2 font-display text-xs tracking-[0.2em] uppercase text-[var(--gold-300)]">
          <Gem size={14} glint={isFull} />
          <span>Personal Note</span>
        </div>
        <h2
          id="message-heading"
          className="mt-2 font-heading text-3xl italic text-[var(--gold-100)] sm:text-4xl"
        >
          {wedding.groom.name}
        </h2>
        <Flourish className="mt-1 mb-5" />

        <div className="mx-auto max-w-[580px] space-y-3.5 text-base leading-relaxed text-[var(--parchment-100)] sm:text-lg">
          {wedding.groomMessage.map((line, index) => {
            const isPlayfulLine = index === 5;
            const isAccent = index === 0 || index === 4;
            const classes = isAccent
              ? "font-semibold text-[var(--gold-100)]"
              : "text-[var(--parchment-100)]";

            if (!isFull) {
              return (
                <p key={index} className={classes}>
                  {line}
                </p>
              );
            }

            return (
              <m.p
                key={index}
                initial={{ y: 8 }}
                whileInView={{ y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{
                  duration: 0.35,
                  delay: index * 0.04,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={classes}
              >
                {line}
                {isPlayfulLine ? (
                  <Gem size={14} glint className="ml-1.5 align-middle" />
                ) : null}
              </m.p>
            );
          })}
        </div>
      </MotionFrame>
    </section>
  );
}
