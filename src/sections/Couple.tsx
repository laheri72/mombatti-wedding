import groomCalSrc from "../assets/calligraphy/couple-groom.webp";
import shaadiCalSrc from "../assets/calligraphy/couple-ni-shaadi.webp";
import brideCalSrc from "../assets/calligraphy/couple-bride.webp";
import { Flourish } from "../components/Flourish";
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
      className="px-3 py-6 sm:px-6 sm:py-10"
    >
      <MotionFrame
        motionTier={motionTier}
        className="mx-auto max-w-[920px] rounded-lg border border-[var(--gold-500)] bg-[var(--parchment-card)] px-5 py-8 text-center shadow-sm sm:px-8"
      >
        <h2
          id="couple-heading"
          className="font-heading text-3xl italic text-[var(--ruby-900)] sm:text-4xl"
        >
          Couple &amp; Families
        </h2>
        <Flourish className="mb-6" />

        <div className="grid items-center gap-6 md:grid-cols-[1fr_auto_1fr]">
          <ConvergeItem
            motionTier={motionTier}
            direction="left"
            className="rounded-md border border-[var(--gold-500)]/80 bg-[var(--parchment-card)] p-5"
          >
            <img
              src={groomCalSrc}
              alt={`Calligraphy for ${wedding.groom.name}, son of ${wedding.groom.father}`}
              width={580}
              height={500}
              loading="lazy"
              decoding="async"
              className="mx-auto h-auto w-48 max-w-full mix-blend-multiply sm:w-56"
            />
            <h3 className="mt-3 font-heading text-2xl font-semibold italic text-[var(--ruby-900)]">
              {wedding.groom.name}
            </h3>
            <p className="mt-1 text-base text-[var(--muted-ink)]">
              Son of {wedding.groom.father}
            </p>
          </ConvergeItem>

          <ConvergeItem
            motionTier={motionTier}
            direction="center"
            className="flex flex-col items-center justify-center py-1"
          >
            <img
              src={shaadiCalSrc}
              alt={wedding.coupleOrnament}
              width={420}
              height={240}
              loading="lazy"
              decoding="async"
              className="h-auto w-28 mix-blend-multiply sm:w-32"
            />
            <p className="mt-1 font-heading text-lg italic text-[var(--ruby-800)]">
              {wedding.coupleOrnament}
            </p>
          </ConvergeItem>

          <ConvergeItem
            motionTier={motionTier}
            direction="right"
            className="rounded-md border border-[var(--gold-500)]/80 bg-[var(--parchment-card)] p-5"
          >
            <img
              src={brideCalSrc}
              alt={`Calligraphy for ${wedding.bride.name}, daughter of ${wedding.bride.father}`}
              width={620}
              height={500}
              loading="lazy"
              decoding="async"
              className="mx-auto h-auto w-48 max-w-full mix-blend-multiply sm:w-56"
            />
            <h3 className="mt-3 font-heading text-2xl font-semibold italic text-[var(--ruby-900)]">
              {wedding.bride.name}
            </h3>
            <p className="mt-1 text-base text-[var(--muted-ink)]">
              Daughter of {wedding.bride.father}
            </p>
          </ConvergeItem>
        </div>
      </MotionFrame>
    </section>
  );
}
