import { useRef, type ReactNode } from "react";
import { m, useScroll, useTransform } from "motion/react";
import type { MotionTier } from "../lib/motionTier";

interface ScrollProgressThreadProps {
  motionTier: MotionTier;
}

/**
 * Hairline gold scroll-progress thread along the top edge in full motion tier.
 */
export function ScrollProgressThread({ motionTier }: ScrollProgressThreadProps) {
  const { scrollYProgress } = useScroll();

  if (motionTier !== "full") {
    return null;
  }

  return (
    <m.div
      aria-hidden="true"
      style={{ scaleX: scrollYProgress, transformOrigin: "0% 50%" }}
      className="pointer-events-none fixed top-0 right-0 left-0 z-40 h-[2.5px] bg-gradient-to-r from-[var(--gold-700)] via-[var(--gold-300)] to-[var(--gold-600)]"
    />
  );
}

interface MotionFrameProps {
  motionTier: MotionTier;
  children: ReactNode;
  className?: string;
}

/**
 * Scroll-scrubbed motion frame: scrubs Y, scale, and gentle opacity in real-time
 * with scroll progress in `full` tier (like video frames controlled by scroll),
 * falls back to lightweight reveal in `lite`, and stays completely static in `static`.
 */
export function MotionFrame({ motionTier, children, className = "" }: MotionFrameProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 95%", "start 45%"],
  });

  const y = useTransform(scrollYProgress, [0, 1], [24, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.975, 1]);
  const opacity = useTransform(scrollYProgress, [0, 1], [0.85, 1]);

  if (motionTier === "static") {
    return <div className={className}>{children}</div>;
  }

  if (motionTier === "lite") {
    return (
      <m.div
        initial={{ opacity: 0.88, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className={className}
      >
        {children}
      </m.div>
    );
  }

  return (
    <m.div ref={ref} style={{ y, scale, opacity }} className={className}>
      {children}
    </m.div>
  );
}

interface ConvergeItemProps {
  motionTier: MotionTier;
  direction: "left" | "right" | "center";
  children: ReactNode;
  className?: string;
}

/**
 * Scroll-scrubbed horizontal convergence for the Groom & Bride couple plates.
 */
export function ConvergeItem({
  motionTier,
  direction,
  children,
  className = "",
}: ConvergeItemProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 95%", "center 60%"],
  });

  const startX = direction === "left" ? -18 : direction === "right" ? 18 : 0;
  const x = useTransform(scrollYProgress, [0, 1], [startX, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], direction === "center" ? [0.9, 1] : [0.97, 1]);

  if (motionTier !== "full") {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div ref={ref} style={{ x, scale }} className={className}>
      {children}
    </m.div>
  );
}

interface TimelineSvgDrawProps {
  motionTier: MotionTier;
}

/**
 * Ornamental SVG flourish path drawn in sync with scroll on Programme entry.
 */
export function TimelineSvgDraw({ motionTier }: TimelineSvgDrawProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 92%", "end 55%"],
  });

  if (motionTier !== "full") {
    return null;
  }

  return (
    <div ref={ref} aria-hidden="true" className="mx-auto mb-4 hidden max-w-md lg:block">
      <svg viewBox="0 0 400 24" className="h-6 w-full overflow-visible">
        <path
          d="M 10 12 Q 100 2, 200 12 T 390 12"
          fill="none"
          stroke="#D9BB7D"
          strokeOpacity="0.35"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <m.path
          d="M 10 12 Q 100 2, 200 12 T 390 12"
          fill="none"
          stroke="#AD8130"
          strokeWidth="1.8"
          strokeLinecap="round"
          style={{ pathLength: scrollYProgress }}
        />
        <circle cx="10" cy="12" r="3" fill="#741629" stroke="#C09A4A" strokeWidth="1" />
        <circle cx="200" cy="12" r="3.5" fill="#741629" stroke="#C09A4A" strokeWidth="1" />
        <circle cx="390" cy="12" r="3" fill="#741629" stroke="#C09A4A" strokeWidth="1" />
      </svg>
    </div>
  );
}
