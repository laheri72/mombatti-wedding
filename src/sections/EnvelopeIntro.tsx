import { useEffect, useState } from "react";
import { m } from "motion/react";
import fmMonogramSrc from "../assets/card/web/calligraphy/fm-monogram.webp";
import { Gem } from "../components/Gem";
import { JewelBackdrop } from "../components/JewelBackdrop";
import { wedding } from "../data/wedding";
import type { GuestInfo } from "../lib/api";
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
  inviteCode?: string;
  guest?: GuestInfo | null;
  guestLoading?: boolean;
  onDismissed?: () => void;
}

export function EnvelopeIntro({
  motionTier,
  inviteCode = "",
  guest = null,
  guestLoading = false,
  onDismissed,
}: EnvelopeIntroProps) {
  const [opened, setOpened] = useState<boolean>(
    () => motionTier === "static" || readSessionOpened(),
  );
  const [opening, setOpening] = useState<boolean>(false);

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
      className="scene-ruby fixed inset-0 z-50 flex flex-col items-center justify-start overflow-y-auto px-4 pt-16 pb-8 text-center text-[var(--parchment-100)] sm:pt-24"
    >
      <JewelBackdrop motionTier={motionTier} />

      <div className="absolute top-4 right-4 z-20">
        <button
          type="button"
          onClick={handleSkip}
          className="inline-flex min-h-12 cursor-pointer items-center rounded-md border border-[var(--gold-300)]/70 bg-[var(--ruby-950)]/85 px-4 text-sm font-semibold tracking-wider uppercase text-[var(--gold-100)] hover:bg-[var(--ruby-800)]"
        >
          {wedding.copy.skipIntro}
        </button>
      </div>

      <div className="relative z-10 w-full max-w-md">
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

        {/* Personalized household greeting slot (fixed min-h prevents CLS when resolving token) */}
        {inviteCode ? (
          <div className="mt-2 flex min-h-[40px] items-center justify-center">
            {guestLoading ? (
              <div
                role="status"
                className="jewel-shimmer-pill inline-flex items-center gap-2 rounded-full border border-[var(--gold-300)]/50 px-4 py-1.5 text-xs font-medium tracking-wide text-[var(--gold-100)]"
              >
                <Gem size={12} glint={isFull} />
                <span>Preparing your personal Dawat Namo…</span>
              </div>
            ) : guest ? (
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--gold-300)]/75 bg-[var(--ruby-950)]/70 px-4 py-1.5 text-sm font-medium text-[var(--gold-100)] shadow-md backdrop-blur-xs">
                <Gem size={13} glint={isFull} />
                <span className="font-heading text-base italic">
                  For {guest.displayName}
                </span>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Sealed envelope stage */}
        <div className="relative mx-auto mt-6 max-w-[340px]">
          {/* Golden aura flare behind envelope upon opening */}
          {opening && isFull ? (
            <m.div
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: [0, 0.85, 0], scale: [0.7, 1.35, 1.6] }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute -inset-6 z-0 rounded-full bg-[radial-gradient(circle,rgba(242,227,191,0.55)_0%,rgba(192,154,74,0.18)_45%,transparent_75%)]"
            />
          ) : null}

          {/* Inner card rising on open */}
          <m.div
            aria-hidden="true"
            initial={{ y: 8, opacity: 0 }}
            animate={opening && isFull ? { y: -56, opacity: 1 } : { y: 8, opacity: 0 }}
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
            className="group relative z-10 block w-full cursor-pointer overflow-hidden rounded-lg border-2 border-[var(--gold-500)] bg-[var(--parchment-card)] px-6 pt-16 pb-8 text-center text-[var(--ink)] shadow-[0_20px_50px_rgba(20,2,6,0.55)] focus-visible:outline-2 focus-visible:outline-[var(--gold-300)]"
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

            {guest ? (
              <p className="mt-4 font-display text-[11px] font-semibold tracking-[0.16em] uppercase text-[var(--gold-800)]">
                {guest.displayName}
              </p>
            ) : null}
            <p
              className={`${guest ? "mt-1" : "mt-5"} font-heading text-2xl font-semibold italic text-[var(--ruby-900)]`}
            >
              {wedding.copy.envelopeCaption}
            </p>
            {guest?.note ? (
              <div
                data-testid="envelope-guest-note"
                className="mt-3 rounded-md border border-[var(--gold-500)]/65 bg-[var(--parchment-200)]/85 px-3.5 py-2.5 text-center shadow-xs"
              >
                <p className="font-display text-[10px] font-semibold tracking-[0.18em] uppercase text-[var(--gold-800)]">
                  Personal Note
                </p>
                <p className="mt-0.5 whitespace-pre-line font-heading text-base leading-snug italic text-[var(--ruby-900)]">
                  {guest.note}
                </p>
              </div>
            ) : null}
            <p className={`${guest?.note ? "mt-3" : "mt-1"} text-sm font-semibold tracking-wider uppercase text-[var(--ruby-700)]`}>
              {wedding.copy.envelopeHint}
            </p>
          </button>
        </div>
      </div>
    </m.div>
  );
}
