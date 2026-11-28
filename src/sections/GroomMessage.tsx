import { m } from "motion/react";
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
      className="px-3 py-6 sm:px-6 sm:py-10"
    >
      <MotionFrame
        motionTier={motionTier}
        className="mx-auto max-w-[680px] overflow-hidden rounded-lg border-2 border-[var(--gold-500)] bg-[var(--parchment-100)] shadow-md"
      >
        <div className="flex items-center justify-between border-b border-[var(--gold-500)]/60 bg-[var(--ruby-900)] px-5 py-3 text-[var(--parchment-100)]">
          <div className="flex items-center gap-2">
            <Gem size={16} glint={isFull} />
            <h2 id="message-heading" className="font-heading text-xl italic text-[var(--gold-100)]">
              {wedding.groom.name}
            </h2>
          </div>
          <span className="font-display text-xs tracking-[0.15em] uppercase text-[var(--gold-300)]">
            Personal Note
          </span>
        </div>

        <div className="space-y-3 px-5 py-6 text-base leading-relaxed text-[var(--ink)] sm:px-8 sm:py-7 sm:text-lg">
          {wedding.groomMessage.map((line, index) => {
            const isPlayfulLine = index === 5;
            const classes =
              index === 0 || index === 4
                ? "font-semibold text-[var(--ruby-800)]"
                : undefined;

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
                initial={{ opacity: 0.65, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{
                  duration: 0.4,
                  delay: index * 0.05,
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
