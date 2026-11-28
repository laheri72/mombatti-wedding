import type { ReactNode } from "react";

interface CardFrameProps {
  children: ReactNode;
  className?: string;
  showCorners?: boolean;
}

/**
 * Printed-card parchment container with double gold border and optional
 * top-left / bottom-right ruby scalloped corner brackets matching the card.
 */
export function CardFrame({ children, className = "", showCorners = true }: CardFrameProps) {
  return (
    <div
      className={`bg-parchment-tessellation relative overflow-hidden rounded-lg border-2 border-[var(--gold-600)] shadow-lg ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-2 rounded border border-[var(--gold-500)]/80"
        aria-hidden="true"
      />
      {showCorners ? (
        <>
          <svg
            viewBox="0 0 120 120"
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 h-20 w-20 sm:h-28 sm:w-28"
          >
            <path
              d="M0,0 L110,0 C90,14 88,36 68,46 C50,55 46,74 34,88 C22,102 10,104 0,114 Z"
              fill="#6D000A"
            />
            <path
              d="M0,0 L110,0 C90,14 88,36 68,46 C50,55 46,74 34,88 C22,102 10,104 0,114"
              fill="none"
              stroke="#C09A4A"
              strokeWidth="2.5"
            />
          </svg>
          <svg
            viewBox="0 0 120 120"
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-0 h-20 w-20 rotate-180 sm:h-28 sm:w-28"
          >
            <path
              d="M0,0 L110,0 C90,14 88,36 68,46 C50,55 46,74 34,88 C22,102 10,104 0,114 Z"
              fill="#6D000A"
            />
            <path
              d="M0,0 L110,0 C90,14 88,36 68,46 C50,55 46,74 34,88 C22,102 10,104 0,114"
              fill="none"
              stroke="#C09A4A"
              strokeWidth="2.5"
            />
          </svg>
        </>
      ) : null}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
