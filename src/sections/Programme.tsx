import card3BgSrc from "../assets/card/web/backgrounds/card-3-programme.webp";
import { Button } from "../components/Button";
import { EventCard } from "../components/EventCard";
import { Flourish } from "../components/Flourish";
import { MotionFrame, TimelineSvgDraw } from "../components/MotionFrame";
import { SceneCardLayer } from "../components/SceneCardLayer";
import { wedding } from "../data/wedding";
import { buildEventIcs, downloadIcsFile } from "../lib/calendar";
import type { MotionTier } from "../lib/motionTier";

interface ProgrammeProps {
  motionTier: MotionTier;
}

export function Programme({ motionTier }: ProgrammeProps) {
  function handleDownloadMainEvent() {
    const mainEvent =
      wedding.events.find((e) => e.id === wedding.mainEventId) ??
      wedding.events[wedding.events.length - 1];
    if (!mainEvent) return;
    const siteUrl = typeof window !== "undefined" ? window.location.origin : undefined;
    const ics = buildEventIcs(mainEvent, { siteUrl });
    downloadIcsFile("mohammed-weds-fatema-shaadi.ics", ics);
  }

  return (
    <section
      id="programme"
      aria-labelledby="programme-heading"
      className="relative overflow-hidden bg-[var(--parchment-card)] px-4 py-14 sm:px-8 sm:py-20"
    >
      <SceneCardLayer imageSrc={card3BgSrc} />

      <div className="relative z-10 mx-auto max-w-[1100px]">
        <div className="text-center">
          <h2
            id="programme-heading"
            className="font-heading text-3xl italic text-[var(--ruby-900)] sm:text-4xl"
          >
            {wedding.copy.programmeTitle}
          </h2>
          <Flourish className="mt-1" />
          <div className="mt-4 flex justify-center">
            <Button variant="secondary" onClick={handleDownloadMainEvent}>
              Add to calendar
            </Button>
          </div>
        </div>

        <TimelineSvgDraw motionTier={motionTier} />

        {/* Vertical timeline on mobile; 3-column layout on desktop */}
        <div className="relative mt-8 space-y-6 pl-5 before:absolute before:top-4 before:bottom-4 before:left-2 before:w-0.5 before:bg-[var(--gold-500)] lg:grid lg:grid-cols-3 lg:gap-6 lg:space-y-0 lg:pl-0 lg:before:hidden">
          {wedding.events.map((event) => (
            <MotionFrame key={event.id} motionTier={motionTier} className="relative flex flex-col">
              <span
                aria-hidden="true"
                className="absolute top-6 -left-[1.15rem] h-3 w-3 rounded-full border-2 border-[var(--gold-600)] bg-[var(--ruby-800)] lg:hidden"
              />
              <div className="w-full flex-1">
                <EventCard event={event} />
              </div>
            </MotionFrame>
          ))}
        </div>

        <Flourish className="mt-8" />
      </div>
    </section>
  );
}
