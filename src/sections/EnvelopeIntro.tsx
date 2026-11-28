import { useEffect, useState } from "react";
import { m } from "motion/react";
import fmMonogramSrc from "../assets/card/web/calligraphy/fm-monogram.webp";
import { wedding } from "../data/wedding";
import type { MotionTier } from "../lib/motionTier";
import { formatIstDate, formatIstTime, formatIstWeekday } from "../lib/time";

const SESSION_KEY = "mwf_intro_opened";

function readSessionOpened(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function writeSessionOpened(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // Ignore when storage is blocked
  }
}

interface EnvelopeIntroProps {
  motionTier: MotionTier;
  onDismissed?: () => void;
}

export function EnvelopeIntro({ motionTier, onDismissed }: EnvelopeIntroProps) {
  const [opened, setOpened] = useState<boolean>(
    () => motionTier === "static" || readSessionOpened(),
  );
  const [opening, setOpening] = useState<boolean>(false);

  // Auto-skip immediately if reduced motion becomes active
  useEffect(() => {
    if (motionTier === "static" && !opened) {
      writeSessionOpened();
      setOpened(true);
      onDismissed?.();
    }
  }, [motionTier, opened, onDismissed]);

  function handleSkip() {
    writeSessionOpened();
    setOpening(false);
    setOpened(true);
    onDismissed?.();
  }

  function handleOpen() {
    if (opening || opened) return;
    setOpening(true);
    writeSessionOpened();
    const durationMs = motionTier === "lite" ? 380 : 1850;
    window.setTimeout(() => {
      setOpened(true);
      onDismissed?.();
    }, durationMs);
  }

  if (opened) {
    return null;
  }

  const isFull = motionTier === "full";

  return (
    <m.div
      role="dialog"
      aria-modal="true"
      aria-label={wedding.copy.envelopeCaption}
      data-section="envelope-intro"
      data-motion-tier={motionTier}
      initial={{ opacity: 1 }}
      animate={opening ? { opacity: 0 } : { opacity: 1 }}
      transition={{ duration: isFull ? 0.55 : 0.35, delay: isFull && opening ? 1.3 : 0 }}
      className="bg-ruby-tessellation fixed inset-0 z-50 flex flex-col items-center justify-start overflow-y-auto px-4 pt-20 pb-8 text-center text-[var(--parchment-100)] sm:pt-28"
    >
      <div className="absolute top-4 right-4">
        <button
          type="button"
          onClick={handleSkip}
          className="inline-flex min-h-12 cursor-pointer items-center rounded-md border border-[var(--gold-300)]/70 bg-[var(--ruby-950)]/80 px-4 text-sm font-semibold tracking-wider uppercase text-[var(--gold-100)] hover:bg-[var(--ruby-800)]"
        >
          {wedding.copy.skipIntro}
        </button>
      </div>

      <div className="w-full max-w-md">
        <div className="min-h-[156px] sm:min-h-[132px]">
          <p className="font-display text-xs leading-5 tracking-[0.22em] uppercase text-[var(--gold-300)]">
            {wedding.mainHijriDate}
          </p>
          <div className="mt-2 min-h-[44px]">
            <h2 className="w-full whitespace-nowrap font-heading text-[clamp(1.3rem,5.4vw,2.25rem)] leading-[1.15] italic text-[var(--parchment-100)]">
              {wedding.copy.heroTitle}
            </h2>
          </div>
          <p className="mt-1.5 min-h-[40px] text-sm leading-5 text-[var(--gold-100)]">
            {formatIstWeekday(wedding.mainDateIso)}, {formatIstDate(wedding.mainDateIso)} ·{" "}
            {formatIstTime(wedding.mainDateIso)} IST · {wedding.venue.name}, {wedding.venue.city}
          </p>
        </div>

        {/* Folded envelope card */}
        <div className="relative mx-auto mt-6 w-full max-w-[340px]">
          {/* Rising inner parchment card (positioned absolutely so it causes 0 layout shift) */}
          <m.div
            aria-hidden="true"
            initial={{ y: 8, opacity: 0 }}
            animate={
              opening && isFull ? { y: -56, opacity: 1 } : { y: 8, opacity: 0 }
            }
            transition={{ duration: 0.85, delay: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute top-0 right-[7%] left-[7%] z-0 rounded-t-md border-2 border-[var(--gold-500)] bg-[var(--parchment-card)] px-4 py-5 text-[var(--ruby-900)] shadow-md"
          >
            {opening && isFull ? (
              <img
                src={fmMonogramSrc}
                alt=""
                aria-hidden="true"
                width={384}
                height={151}
                decoding="async"
                className="mx-auto h-auto w-16 object-contain"
              />
            ) : null}
            <p className="mt-1 font-heading text-xl italic">{wedding.copy.heroTitle}</p>
          </m.div>

          {/* Envelope body */}
          <button
            type="button"
            onClick={handleOpen}
            className="group relative z-10 block w-full cursor-pointer overflow-hidden rounded-lg border-2 border-[var(--gold-500)] bg-[var(--parchment-card)] px-6 pt-16 pb-8 text-center text-[var(--ink)] shadow-2xl focus-visible:outline-2 focus-visible:outline-[var(--gold-300)]"
          >
            {/* Top triangular envelope flap */}
            <m.div
              aria-hidden="true"
              style={{ transformOrigin: "top center" }}
              animate={
                opening && isFull
                  ? { rotateX: 165, opacity: 0.45 }
                  : { rotateX: 0, opacity: 1 }
              }
              transition={{ duration: 0.65, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute top-0 right-0 left-0 h-24"
            >
              <svg viewBox="0 0 340 96" className="h-full w-full" preserveAspectRatio="none">
                <polygon
                  points="0,0 340,0 170,92"
                  fill="#EBD4BD"
                  stroke="#AD8130"
                  strokeWidth="2"
                />
              </svg>
            </m.div>

            {/* FM Wax seal */}
            <m.div
              animate={
                opening
                  ? { scale: 0.72, opacity: 0 }
                  : isFull
                    ? { scale: [1, 1.04, 1] }
                    : { scale: 1 }
              }
              transition={
                opening
                  ? { duration: 0.35 }
                  : { duration: 2.6, repeat: Infinity, ease: "easeInOut" }
              }
              className="relative z-10 mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 border-[var(--gold-600)] bg-[var(--parchment-card)] p-2 shadow-lg ring-2 ring-[var(--gold-300)]/60 ring-offset-2 ring-offset-[var(--ruby-800)]"
            >
              <img
                src={fmMonogramSrc}
                alt={`${wedding.monogram} wax seal`}
                width={384}
                height={151}
                decoding="sync"
                className="h-auto w-full object-contain"
              />
            </m.div>

            <p className="mt-5 font-heading text-2xl font-semibold italic text-[var(--ruby-900)]">
              {wedding.copy.envelopeCaption}
            </p>
            <p className="mt-1 text-sm font-semibold tracking-wider uppercase text-[var(--ruby-700)]">
              {wedding.copy.envelopeHint}
            </p>
          </button>
        </div>
      </div>
    </m.div>
  );
}
