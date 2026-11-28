import { wedding } from "../data/wedding";
import type { MotionTier } from "../lib/motionTier";

interface EnvelopeIntroProps {
  motionTier: MotionTier;
}

/**
 * Static M3 envelope crest; M6 upgrades this into the interactive tap-to-open reveal.
 */
export function EnvelopeIntro({ motionTier }: EnvelopeIntroProps) {
  return (
    <div
      aria-label={wedding.copy.envelopeCaption}
      data-section="envelope-intro"
      data-motion-tier={motionTier}
      className="bg-ruby-tessellation border-b-2 border-[var(--gold-500)] px-4 py-3 text-[var(--parchment-100)]"
    >
      <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <svg
            width="36"
            height="36"
            viewBox="0 0 48 48"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="24" cy="24" r="22" fill="#901B32" stroke="#D9BB7D" strokeWidth="2" />
            <circle cx="24" cy="24" r="18" fill="none" stroke="#F2E3BF" strokeWidth="0.75" strokeOpacity="0.6" />
            <text
              x="24"
              y="29"
              textAnchor="middle"
              fontFamily="Cinzel, Georgia, serif"
              fontSize="14"
              fontWeight="600"
              letterSpacing="1.5"
              fill="#FCF3E8"
            >
              {wedding.monogram}
            </text>
          </svg>
          <div>
            <p className="font-heading text-lg leading-tight italic text-[var(--gold-100)]">
              {wedding.copy.envelopeCaption}
            </p>
            <p className="text-xs tracking-wide text-[var(--parchment-200)]">
              {wedding.copy.heroTitle}
            </p>
          </div>
        </div>
        <a
          href="#top"
          className="inline-flex min-h-12 shrink-0 items-center rounded border border-[var(--gold-300)]/50 px-3 text-xs font-medium tracking-wider uppercase text-[var(--gold-100)] hover:bg-[var(--ruby-800)]"
        >
          {wedding.copy.skipIntro}
        </a>
      </div>
    </div>
  );
}
