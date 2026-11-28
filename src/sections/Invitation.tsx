import bismillahSrc from "../assets/calligraphy/bismillah.webp";
import headerSrc from "../assets/calligraphy/invitation-header.webp";
import bodySrc from "../assets/calligraphy/invitation-body.webp";
import closingSrc from "../assets/calligraphy/invitation-closing.webp";
import { CardFrame } from "../components/Cartouche";
import { Flourish } from "../components/Flourish";
import { MotionFrame } from "../components/MotionFrame";
import { wedding } from "../data/wedding";
import type { MotionTier } from "../lib/motionTier";

interface InvitationProps {
  motionTier: MotionTier;
}

export function Invitation({ motionTier }: InvitationProps) {
  return (
    <section
      id="invitation"
      aria-labelledby="invitation-heading"
      className="px-3 py-6 sm:px-6 sm:py-10"
    >
      <MotionFrame motionTier={motionTier} className="mx-auto max-w-[760px]">
        <CardFrame className="px-4 py-8 sm:px-10 sm:py-10">
          <h2
            id="invitation-heading"
            className="text-center font-heading text-3xl italic text-[var(--ruby-900)]"
          >
            Dawat Namo
          </h2>
          <Flourish className="mb-4" />

          <div className="mx-auto flex max-w-[580px] flex-col items-center space-y-4">
            <img
              src={bismillahSrc}
              alt="Bismillah ir-Rahman ir-Rahim"
              width={415}
              height={263}
              loading="lazy"
              decoding="async"
              className="h-auto w-44 max-w-full sm:w-52"
            />
            <img
              src={headerSrc}
              alt="Alhamdulillah shukran lillah and Urdu couplet from the printed wedding card"
              width={1120}
              height={380}
              loading="lazy"
              decoding="async"
              className="h-auto w-full mix-blend-multiply"
            />
            <img
              src={bodySrc}
              alt="Lisan al-Dawat invitation text from the printed wedding card"
              width={1260}
              height={460}
              loading="lazy"
              decoding="async"
              className="h-auto w-full mix-blend-multiply"
            />
            <img
              src={closingSrc}
              alt="Nikah blessings, invitation request, date box for 14 January 2027 at 12:30 PM at Mazaar e Najmi, and family salaam"
              width={1160}
              height={820}
              loading="lazy"
              decoding="async"
              className="h-auto w-full rounded"
            />
          </div>

          <p className="mx-auto mt-6 max-w-lg border-t border-[var(--gold-500)]/60 pt-4 text-center text-base font-medium text-[var(--ruby-800)]">
            {wedding.nikahWording}
          </p>
        </CardFrame>
      </MotionFrame>
    </section>
  );
}
