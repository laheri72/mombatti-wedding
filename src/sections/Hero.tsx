import { useRef } from "react";
import { m, useScroll, useTransform } from "motion/react";
import cartoucheSrc from "../assets/calligraphy/cover-cartouche.webp";
import cartoucheSmSrc from "../assets/calligraphy/cover-cartouche-sm.webp";
import fmMonogramSrc from "../assets/ornaments/fm-monogram.webp";
import { LinkButton } from "../components/Button";
import { CardFrame } from "../components/Cartouche";
import { Countdown } from "../components/Countdown";
import { wedding } from "../data/wedding";
import type { MotionTier } from "../lib/motionTier";
import { formatIstTime } from "../lib/time";

interface HeroProps {
  motionTier: MotionTier;
}

export function Hero({ motionTier }: HeroProps) {
  const mainTime = formatIstTime(wedding.mainDateIso);
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const cartoucheY = useTransform(scrollYProgress, [0, 1], [0, -18]);
  const cartoucheScale = useTransform(scrollYProgress, [0, 1], [1, 0.96]);
  const isFull = motionTier === "full";

  return (
    <header ref={heroRef} id="top" data-section="hero" className="px-3 py-3 sm:px-6 sm:py-6">
      <div className="mx-auto max-w-[760px]">
        <CardFrame className="px-4 py-4 text-center sm:px-10 sm:py-8">
          {/* Subtle SVG rose-gold & ruby corner accents */}
          <svg
            viewBox="0 0 120 120"
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 hidden h-24 w-24 opacity-85 sm:block md:h-28 md:w-28"
          >
            <path d="M110,10 C82,18 65,36 52,60" fill="none" stroke="#AD8130" strokeWidth="1.5" />
            <path d="M88,20 C76,12 64,16 60,26 C72,30 82,28 88,20 Z" fill="#C98F7B" fillOpacity="0.65" />
            <path d="M72,38 C58,34 48,42 46,52 C58,52 68,46 72,38 Z" fill="#C98F7B" fillOpacity="0.65" />
            <polygon points="96,24 103,31 96,41 89,31" fill="#901B32" stroke="#D9BB7D" strokeWidth="1" />
            <circle cx="62" cy="48" r="4" fill="#901B32" stroke="#D9BB7D" strokeWidth="0.9" />
          </svg>
          <svg
            viewBox="0 0 120 120"
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-3 hidden h-24 w-24 rotate-180 opacity-85 sm:block md:h-28 md:w-28"
          >
            <path d="M110,10 C82,18 65,36 52,60" fill="none" stroke="#AD8130" strokeWidth="1.5" />
            <path d="M88,20 C76,12 64,16 60,26 C72,30 82,28 88,20 Z" fill="#C98F7B" fillOpacity="0.65" />
            <path d="M72,38 C58,34 48,42 46,52 C58,52 68,46 72,38 Z" fill="#C98F7B" fillOpacity="0.65" />
            <polygon points="96,24 103,31 96,41 89,31" fill="#901B32" stroke="#D9BB7D" strokeWidth="1" />
            <circle cx="62" cy="48" r="4" fill="#901B32" stroke="#D9BB7D" strokeWidth="0.9" />
          </svg>

          <p className="font-display text-xs font-semibold tracking-[0.2em] uppercase text-[var(--gold-800)]">
            {wedding.mainHijriDate}
          </p>

          <m.div
            style={isFull ? { y: cartoucheY, scale: cartoucheScale } : undefined}
            className="mx-auto mt-2 w-44 max-w-[60%] sm:w-56"
          >
            <img
              src={cartoucheSrc}
              srcSet={`${cartoucheSmSrc} 380w, ${cartoucheSrc} 640w`}
              sizes="(max-width: 640px) 190px, 240px"
              alt="Arabic calligraphy for Fatema and Mohammed inside a gold scalloped cartouche"
              width={640}
              height={876}
              fetchPriority="high"
              decoding="sync"
              className="mx-auto h-auto w-full object-contain"
            />
          </m.div>

          {/* Printed cover date lockup */}
          <div className="mx-auto mt-2 max-w-sm text-[var(--ruby-800)]">
            <p className="font-display text-base font-medium tracking-[0.18em] uppercase sm:text-xl">
              January
            </p>
            <div className="mt-0.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3">
              <div className="border-y border-[var(--gold-600)] py-1 font-display text-xs font-medium tracking-[0.14em] uppercase sm:text-sm">
                Thursday
              </div>
              <div className="font-display text-3xl leading-none font-semibold text-[var(--ruby-800)] sm:text-5xl">
                14
              </div>
              <div className="border-y border-[var(--gold-600)] py-1 font-display text-xs font-medium tracking-[0.12em] uppercase sm:text-sm">
                At {mainTime}
              </div>
            </div>
            <p className="mt-0.5 font-display text-sm font-medium tracking-[0.2em] sm:text-lg">
              2027
            </p>
          </div>

          <div className="mt-2 min-h-[36px] sm:min-h-[44px]">
            <h1
              className={`w-full whitespace-nowrap font-heading text-[clamp(1.15rem,5vw,2.25rem)] leading-[1.2] font-semibold italic ${
                isFull ? "gold-shimmer-once" : "text-[var(--ruby-900)]"
              }`}
            >
              {wedding.copy.heroTitle}
            </h1>
          </div>
          <p className="mt-0.5 text-sm font-medium text-[var(--ink)] sm:text-base">
            {wedding.venue.name}, {wedding.venue.city}
          </p>

          <Countdown />

          <nav
            aria-label="Primary actions"
            className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:mt-5 sm:gap-3"
          >
            <LinkButton href="#programme" variant="primary">
              {wedding.copy.mainCta}
            </LinkButton>
            <LinkButton href="#venue" variant="secondary">
              Venue
            </LinkButton>
            <LinkButton href="#rsvp" variant="secondary">
              RSVP
            </LinkButton>
          </nav>

          <div className="mx-auto mt-4 w-28 sm:mt-5 sm:w-36">
            <img
              src={fmMonogramSrc}
              alt={`${wedding.monogram} monogram`}
              width={520}
              height={240}
              className="mx-auto h-auto w-full mix-blend-multiply"
            />
          </div>
        </CardFrame>
      </div>
    </header>
  );
}
