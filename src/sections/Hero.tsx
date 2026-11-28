import { useRef } from "react";
import { m, useScroll, useTransform } from "motion/react";
import bismillahGoldSrc from "../assets/card/web/calligraphy/bismillah-gold.webp";
import fmMonogramSrc from "../assets/card/web/calligraphy/fm-monogram.webp";
import cartoucheSrc from "../assets/card/web/cutouts/cartouche-cover.webp";
import sprayBlSrc from "../assets/card/web/cutouts/spray-bl.webp";
import sprayBrSrc from "../assets/card/web/cutouts/spray-br.webp";
import sprayTlSrc from "../assets/card/web/cutouts/spray-tl.webp";
import sprayTrSrc from "../assets/card/web/cutouts/spray-tr.webp";
import { LinkButton } from "../components/Button";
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

  const cartoucheY = useTransform(scrollYProgress, [0, 1], [0, -24]);
  const cartoucheScale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);
  const tlX = useTransform(scrollYProgress, [0, 1], [0, -10]);
  const tlY = useTransform(scrollYProgress, [0, 1], [0, -10]);
  const tlRotate = useTransform(scrollYProgress, [0, 1], [0, -2.5]);
  const trX = useTransform(scrollYProgress, [0, 1], [0, 10]);
  const trY = useTransform(scrollYProgress, [0, 1], [0, -10]);
  const trRotate = useTransform(scrollYProgress, [0, 1], [0, 2.5]);
  const blX = useTransform(scrollYProgress, [0, 1], [0, -8]);
  const blY = useTransform(scrollYProgress, [0, 1], [0, 10]);
  const blRotate = useTransform(scrollYProgress, [0, 1], [0, 2]);
  const brX = useTransform(scrollYProgress, [0, 1], [0, 8]);
  const brY = useTransform(scrollYProgress, [0, 1], [0, 10]);
  const brRotate = useTransform(scrollYProgress, [0, 1], [0, -2]);
  const isFull = motionTier === "full";

  return (
    <header
      ref={heroRef}
      id="top"
      data-section="hero"
      className="bg-parchment-tessellation relative overflow-hidden px-5 pt-9 pb-12 text-center sm:px-12 sm:py-14"
    >
      {/* Parallax transparent ruby & rose-gold corner sprays */}
      <m.img
        src={sprayTlSrc}
        alt=""
        aria-hidden="true"
        width={423}
        height={377}
        decoding="async"
        style={isFull ? { x: tlX, y: tlY, rotate: tlRotate } : undefined}
        className="pointer-events-none absolute top-0 left-0 z-0 h-auto w-[31vw] max-w-[230px] select-none opacity-90"
      />
      <m.img
        src={sprayTrSrc}
        alt=""
        aria-hidden="true"
        width={300}
        height={388}
        decoding="async"
        style={isFull ? { x: trX, y: trY, rotate: trRotate } : undefined}
        className="pointer-events-none absolute top-0 right-0 z-0 h-auto w-[30vw] max-w-[195px] select-none opacity-90"
      />
      <m.img
        src={sprayBlSrc}
        alt=""
        aria-hidden="true"
        width={316}
        height={551}
        decoding="async"
        style={isFull ? { x: blX, y: blY, rotate: blRotate } : undefined}
        className="pointer-events-none absolute bottom-0 left-0 z-0 h-auto w-[30vw] max-w-[205px] select-none opacity-85"
      />
      <m.img
        src={sprayBrSrc}
        alt=""
        aria-hidden="true"
        width={411}
        height={425}
        decoding="async"
        style={isFull ? { x: brX, y: brY, rotate: brRotate } : undefined}
        className="pointer-events-none absolute right-0 bottom-0 z-0 h-auto w-[31vw] max-w-[225px] select-none opacity-85"
      />

      <div className="relative z-10 mx-auto max-w-[680px]">
        <img
          src={bismillahGoldSrc}
          alt="Bismillah ir-Rahman ir-Rahim"
          width={387}
          height={116}
          decoding="async"
          className="mx-auto mb-2 h-auto w-36 max-w-[55%] object-contain sm:w-44"
        />
        <p className="font-display text-xs font-semibold tracking-[0.2em] uppercase text-[var(--gold-800)]">
          {wedding.mainHijriDate}
        </p>

        <m.div
          style={isFull ? { y: cartoucheY, scale: cartoucheScale } : undefined}
          className="mx-auto mt-3 w-48 max-w-[64%] sm:w-60"
        >
          <img
            src={cartoucheSrc}
            alt="Arabic calligraphy for Fatema and Mohammed inside a gold scalloped cartouche"
            width={500}
            height={678}
            fetchPriority="high"
            decoding="sync"
            className="mx-auto h-auto w-full object-contain drop-shadow-sm"
          />
        </m.div>

        {/* Printed cover date lockup */}
        <div className="mx-auto mt-3 max-w-sm text-[var(--ruby-800)]">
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
          className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:gap-3"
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

        <div className="mx-auto mt-5 w-28 sm:w-36">
          <img
            src={fmMonogramSrc}
            alt={`${wedding.monogram} monogram`}
            width={384}
            height={151}
            decoding="async"
            className="mx-auto h-auto w-full object-contain"
          />
        </div>
      </div>
    </header>
  );
}
