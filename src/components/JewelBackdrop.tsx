import type { MotionTier } from "../lib/motionTier";

interface JewelBackdropProps {
  motionTier: MotionTier;
}

/**
 * Ambient faceted ruby & gold-rim corner jewels subtly layered into #5A0B18 scenes.
 */
export function JewelBackdrop({ motionTier }: JewelBackdropProps) {
  const pulseClass = motionTier === "full" ? "jewel-pulse" : "";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Top-left faceted ruby marquise */}
      <svg
        viewBox="0 0 48 64"
        className={`absolute top-5 left-4 h-12 w-9 rotate-[-18deg] opacity-20 sm:left-8 sm:h-16 sm:w-12 ${pulseClass}`}
      >
        <polygon points="24,2 44,24 24,62 4,24" fill="#A9273D" stroke="#D9BB7D" strokeWidth="1.5" />
        <polygon points="24,2 34,24 24,42 14,24" fill="#E06B7F" opacity="0.55" />
      </svg>

      {/* Top-right miniature diamond */}
      <svg
        viewBox="0 0 32 32"
        className="absolute top-10 right-6 h-5 w-5 rotate-12 opacity-25 sm:right-12 sm:h-7 sm:w-7"
      >
        <polygon points="16,2 30,16 16,30 2,16" fill="#901B32" stroke="#F2E3BF" strokeWidth="1.4" />
      </svg>

      {/* Bottom-right faceted teardrop */}
      <svg
        viewBox="0 0 48 64"
        className={`absolute right-4 bottom-6 h-12 w-9 rotate-[20deg] opacity-20 sm:right-10 sm:h-16 sm:w-12 ${pulseClass}`}
      >
        <polygon points="24,2 44,24 24,62 4,24" fill="#901B32" stroke="#D9BB7D" strokeWidth="1.5" />
        <polygon points="24,2 34,24 24,42 14,24" fill="#C93750" opacity="0.6" />
      </svg>

      {/* Bottom-left tiny gold star glint */}
      <svg
        viewBox="0 0 24 24"
        className="absolute bottom-10 left-8 h-4 w-4 opacity-30 sm:left-16 sm:h-5 sm:w-5"
      >
        <path d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5 Z" fill="#F2E3BF" />
      </svg>
    </div>
  );
}
