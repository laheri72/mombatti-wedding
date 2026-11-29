import fatemaCalSrc from "../assets/card/web/calligraphy/fatema.webp";
import mohammedCalSrc from "../assets/card/web/calligraphy/mohammed.webp";
import shaadiCalSrc from "../assets/card/web/calligraphy/shaadi.webp";
import { Flourish } from "../components/Flourish";
import { JewelBackdrop } from "../components/JewelBackdrop";
import { ConvergeItem, MotionFrame } from "../components/MotionFrame";
import { wedding } from "../data/wedding";
import type { MotionTier } from "../lib/motionTier";

interface CoupleProps {
  motionTier: MotionTier;
}

export function Couple({ motionTier }: CoupleProps) {
  return (
    <section
      id="couple"
      aria-labelledby="couple-heading"
      className="scene-ruby relative overflow-hidden px-4 py-12 text-center text-[var(--parchment-100)] sm:px-8 sm:py-16"
    >
      <JewelBackdrop motionTier={motionTier} />
      <MotionFrame motionTier={motionTier} className="relative z-10 mx-auto max-w-[880px]">
        <h2
          id="couple-heading"
          className="font-heading text-3xl italic text-[var(--gold-100)] sm:text-4xl"
        >
          Couple &amp; Families
        </h2>
        <Flourish className="mb-6" />

        {/* Soft organic cream aura lets authentic ruby calligraphy gleam over #5A0B18 with zero rectangle boxes */}
        <div className="aura-cream mx-auto max-w-[780px] px-6 py-12 sm:px-12 sm:py-16">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-6">
            <ConvergeItem motionTier={motionTier} direction="left" offsetPx={20}>
              <img
                src={mohammedCalSrc}
                alt={`Calligraphy for ${wedding.groom.name}`}
                width={302}
                height={320}
                loading="lazy"
                decoding="async"
                className="mx-auto h-auto w-24 max-w-full object-contain sm:w-44"
              />
            </ConvergeItem>

            <ConvergeItem
              motionTier={motionTier}
              direction="center"
              className="flex flex-col items-center justify-center px-1"
            >
              <img
                src={shaadiCalSrc}
                alt={wedding.coupleOrnament}
                width={160}
                height={120}
                loading="lazy"
                decoding="async"
                className="h-auto w-14 object-contain sm:w-24"
              />
            </ConvergeItem>

            <ConvergeItem motionTier={motionTier} direction="right" offsetPx={20}>
              <img
                src={fatemaCalSrc}
                alt={`Calligraphy for ${wedding.bride.name}`}
                width={336}
                height={277}
                loading="lazy"
                decoding="async"
                className="mx-auto h-auto w-24 max-w-full object-contain sm:w-44"
              />
            </ConvergeItem>
          </div>
        </div>

        <div className="mx-auto mt-2 grid max-w-[680px] gap-5 sm:grid-cols-[1fr_auto_1fr] sm:items-baseline sm:gap-6">
          <div>
            <h3 className="font-heading text-2xl font-semibold italic text-[var(--gold-100)]">
              {wedding.groom.name}
            </h3>
            <p className="mt-1 text-base text-[var(--parchment-200)]">
              Son of {wedding.groom.father}
            </p>
          </div>

          <p className="hidden font-heading text-lg italic text-[var(--gold-300)] sm:block">
            {wedding.coupleOrnament}
          </p>

          <div>
            <h3 className="font-heading text-2xl font-semibold italic text-[var(--gold-100)]">
              {wedding.bride.name}
            </h3>
            <p className="mt-1 text-base text-[var(--parchment-200)]">
              Daughter of {wedding.bride.father}
            </p>
          </div>
        </div>
      </MotionFrame>
    </section>
  );
}
