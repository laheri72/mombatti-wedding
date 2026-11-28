import card2BgSrc from "../assets/card/web/backgrounds/card-2-invitation.webp";
import block01Src from "../assets/card/web/invitation-text/01-bismillah-alhamdulillah-couplet.webp";
import block02Src from "../assets/card/web/invitation-text/02-lisan-al-dawat-paragraph.webp";
import block03Src from "../assets/card/web/invitation-text/03-names-parentage-block.webp";
import block04Src from "../assets/card/web/invitation-text/04-nikah-and-request.webp";
import block05Src from "../assets/card/web/invitation-text/05-signoff-salaam.webp";
import frameDetailsSrc from "../assets/card/web/ornaments/frame-details-gold.webp";
import { Flourish } from "../components/Flourish";
import { MaskWipeReveal, MotionFrame } from "../components/MotionFrame";
import { SceneCardLayer } from "../components/SceneCardLayer";
import { wedding } from "../data/wedding";
import type { MotionTier } from "../lib/motionTier";
import { formatIstDate, formatIstTime } from "../lib/time";

interface InvitationProps {
  motionTier: MotionTier;
}

const PRE_FRAME_BLOCKS = [
  {
    src: block01Src,
    width: 650,
    height: 313,
    maxWidthClass: "max-w-[500px]",
    alt: "Bismillah ir-Rahman ir-Rahim, Alhamdulillah shukran lillah, and Urdu couplet (original script)",
  },
  {
    src: block02Src,
    width: 828,
    height: 240,
    maxWidthClass: "max-w-[580px]",
    alt: "Lisan al-Dawat invitation text with honorific lines for Syedna Mohammed Burhanuddin and Syedna Mufaddal Saifuddin (original script)",
  },
  {
    src: block03Src,
    width: 968,
    height: 399,
    maxWidthClass: "max-w-[600px]",
    alt: "Calligraphy naming Mulla Mohammed son of Mufaddal Bhai Mombatti wala and Fatema daughter of Shaikh Mustafa Bhai Rampurawala with Nikah blessing line (original script)",
  },
  {
    src: block04Src,
    width: 654,
    height: 109,
    maxWidthClass: "max-w-[500px]",
    alt: "Invitation request to graciously attend and add to our joy (original script)",
  },
] as const;

export function Invitation({ motionTier }: InvitationProps) {
  return (
    <section
      id="invitation"
      aria-labelledby="invitation-heading"
      className="relative overflow-hidden bg-[var(--parchment-card)] px-6 py-16 sm:px-10 sm:py-20"
    >
      <SceneCardLayer imageSrc={card2BgSrc} />

      <MotionFrame motionTier={motionTier} className="relative z-10 mx-auto max-w-[680px]">
        <h2
          id="invitation-heading"
          className="text-center font-heading text-3xl italic text-[var(--ruby-900)] sm:text-4xl"
        >
          Dawat Namo
        </h2>
        <Flourish className="mb-6" />

        <div className="mx-auto flex flex-col items-center space-y-5">
          {PRE_FRAME_BLOCKS.map((block, index) => (
            <MaskWipeReveal
              key={block.src}
              motionTier={motionTier}
              delayMs={index * 90}
              className={`w-full ${block.maxWidthClass}`}
            >
              <img
                src={block.src}
                alt={block.alt}
                width={block.width}
                height={block.height}
                loading="lazy"
                decoding="async"
                className="mx-auto h-auto w-full object-contain"
              />
            </MaskWipeReveal>
          ))}

          {/* Scalloped gold details box from the printed card */}
          <MaskWipeReveal
            motionTier={motionTier}
            delayMs={360}
            className="w-full max-w-[340px]"
          >
            <div className="relative mx-auto flex aspect-[408/153] w-full items-center justify-center px-6 py-3 text-center">
              <img
                src={frameDetailsSrc}
                alt=""
                aria-hidden="true"
                width={408}
                height={153}
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute inset-0 h-full w-full object-contain"
              />
              <div className="relative z-10 font-display text-[11px] leading-tight font-semibold tracking-wider text-[var(--ruby-900)] sm:text-xs">
                <p>{formatIstDate(wedding.mainDateIso)}</p>
                <p className="mt-0.5 text-[var(--ruby-800)]">
                  {formatIstTime(wedding.mainDateIso)} IST
                </p>
                <p className="mt-0.5 text-[var(--ink)]">{wedding.venue.name}</p>
              </div>
            </div>
          </MaskWipeReveal>

          <MaskWipeReveal
            motionTier={motionTier}
            delayMs={450}
            className="w-full max-w-[220px]"
          >
            <img
              src={block05Src}
              alt="Mombatti wala family na salaam sign-off (original script)"
              width={261}
              height={60}
              loading="lazy"
              decoding="async"
              className="mx-auto h-auto w-full object-contain"
            />
          </MaskWipeReveal>
        </div>

        <p className="mx-auto mt-8 max-w-lg border-t border-[var(--gold-500)]/50 pt-4 text-center text-base font-medium text-[var(--ruby-800)]">
          {wedding.nikahWording}
        </p>
      </MotionFrame>
    </section>
  );
}
