import { Gem } from "./Gem";

interface JewelLoaderProps {
  label?: string;
  tone?: "light" | "dark";
  compact?: boolean;
}

/**
 * Ruby-and-gold orbital jewel loader themed from the printed wedding card's gem motif.
 */
export function JewelLoader({
  label = "Unsealing invitation…",
  tone = "light",
  compact = false,
}: JewelLoaderProps) {
  const isDark = tone === "dark";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center text-center ${
        compact ? "gap-2 py-2" : "gap-3 py-6"
      }`}
    >
      <div className={`relative flex items-center justify-center ${compact ? "h-10 w-10" : "h-14 w-14"}`}>
        <svg
          viewBox="0 0 56 56"
          aria-hidden="true"
          className="jewel-orbit-spin absolute inset-0 h-full w-full"
        >
          <circle
            cx="28"
            cy="28"
            r="25"
            fill="none"
            stroke="#C09A4A"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <circle
            cx="28"
            cy="28"
            r="25"
            fill="none"
            stroke={isDark ? "#F2E3BF" : "#901B32"}
            strokeWidth="1.8"
            strokeDasharray="34 124"
            strokeLinecap="round"
          />
        </svg>
        <span className="jewel-pulse inline-flex items-center justify-center">
          <Gem size={compact ? 18 : 24} />
        </span>
      </div>
      {label ? (
        <p
          className={`font-heading text-base italic sm:text-lg ${
            isDark ? "text-[var(--gold-100)]" : "text-[var(--ruby-800)]"
          }`}
        >
          {label}
        </p>
      ) : null}
    </div>
  );
}
