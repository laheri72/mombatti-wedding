import { useState } from "react";
import { Button, LinkButton } from "../components/Button";
import { Flourish } from "../components/Flourish";
import { Gem } from "../components/Gem";
import { MotionFrame } from "../components/MotionFrame";
import { wedding } from "../data/wedding";
import type { MotionTier } from "../lib/motionTier";

interface VenueProps {
  motionTier: MotionTier;
}

export function Venue({ motionTier }: VenueProps) {
  const [copied, setCopied] = useState(false);
  const mapsHref = wedding.venue.mapsUrl ?? wedding.venue.mapsSearchUrl;

  async function handleShareLocation() {
    const shareData = {
      title: `${wedding.venue.name}, ${wedding.venue.city}`,
      text: `${wedding.copy.heroTitle} — ${wedding.venue.name}, ${wedding.venue.city}`,
      url: mapsHref,
    };

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // Fallback to clipboard if user cancels or platform rejects
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(mapsHref);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 3000);
      } catch {
        // Clipboard blocked; Maps link remains directly usable
      }
    }
  }

  return (
    <section
      id="venue"
      aria-labelledby="venue-heading"
      className="scene-ruby relative px-5 py-12 text-center text-[var(--parchment-100)] sm:px-8 sm:py-16"
    >
      <MotionFrame motionTier={motionTier} className="mx-auto max-w-[680px]">
        <div className="inline-flex items-center gap-2 font-display text-xs font-semibold tracking-[0.2em] uppercase text-[var(--gold-300)]">
          <span className="relative inline-flex items-center justify-center">
            {motionTier === "full" ? (
              <span
                aria-hidden="true"
                className="absolute inline-flex h-5 w-5 animate-ping rounded-full bg-[var(--gold-300)]/40"
              />
            ) : null}
            <Gem size={14} glint={motionTier === "full"} />
          </span>
          Venue
        </div>
        <h2
          id="venue-heading"
          className="mt-2 font-heading text-3xl font-semibold italic text-[var(--gold-100)] sm:text-4xl"
        >
          {wedding.venue.name}, {wedding.venue.city}
        </h2>
        <Flourish className="mt-1" />

        {wedding.venue.address ? (
          <p className="mt-2 text-base text-[var(--parchment-100)]">{wedding.venue.address}</p>
        ) : null}
        {wedding.venue.entranceNote ? (
          <p className="mt-1 text-sm text-[var(--gold-100)]">{wedding.venue.entranceNote}</p>
        ) : null}

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <LinkButton href={mapsHref} target="_blank" rel="noopener noreferrer" variant="secondary">
            Open in Maps
          </LinkButton>
          <Button variant="ghost-light" onClick={handleShareLocation}>
            {copied ? "Location link copied" : "Share location"}
          </Button>
        </div>

        {wedding.venue.mapsEmbedUrl ? (
          <div className="mt-7 overflow-hidden rounded-lg border border-[var(--gold-500)]/60 bg-[var(--ruby-950)] shadow-lg">
            <iframe
              src={wedding.venue.mapsEmbedUrl}
              title={`Map for ${wedding.venue.name}, ${wedding.venue.city}`}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              className="h-64 w-full border-0 sm:h-80"
            />
          </div>
        ) : null}
      </MotionFrame>
    </section>
  );
}
