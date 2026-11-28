import { useState } from "react";
import fmMonogramSrc from "../assets/card/web/calligraphy/fm-monogram.webp";
import { Button } from "../components/Button";
import { wedding } from "../data/wedding";

export function Footer() {
  const [copied, setCopied] = useState(false);

  async function handleShareInvitation() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const text = `${wedding.groomMessage.join("\n\n")}\n\n${url}`.trim();

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: wedding.copy.shareTitle,
          text: wedding.groomMessage.join("\n\n"),
          url,
        });
        return;
      } catch {
        // Fall through to WhatsApp share
      }
    }

    if (typeof window !== "undefined") {
      const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    }
  }

  return (
    <footer
      id="end"
      className="safe-bottom border-t border-[var(--gold-500)]/30 bg-[var(--ruby-950)] px-4 py-10 text-center text-[var(--parchment-100)]"
    >
      <div className="mx-auto max-w-[680px]">
        <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full border border-[var(--gold-500)] bg-[var(--parchment-card)] p-2 shadow-md">
          <img
            src={fmMonogramSrc}
            alt={`${wedding.monogram} monogram`}
            width={384}
            height={151}
            loading="lazy"
            decoding="async"
            className="h-auto w-full object-contain"
          />
        </div>
        <p className="mt-3 font-heading text-2xl italic text-[var(--gold-100)]">
          {wedding.familySignoff}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Button variant="ghost-light" onClick={handleShareInvitation}>
            {copied ? "Opening WhatsApp…" : "Share this invitation"}
          </Button>
          {wedding.hostWhatsApp ? (
            <a
              href={`https://wa.me/${wedding.hostWhatsApp.digits}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center rounded-md border border-[var(--gold-300)]/40 px-4 text-sm font-medium text-[var(--gold-100)] hover:bg-[var(--ruby-800)]/60"
            >
              WhatsApp Help ({wedding.hostWhatsApp.display})
            </a>
          ) : null}
          <a
            href="#top"
            className="inline-flex min-h-12 items-center px-4 text-sm font-medium text-[var(--gold-300)] underline underline-offset-4 hover:text-[var(--gold-100)]"
          >
            Back to top
          </a>
        </div>
      </div>
    </footer>
  );
}
