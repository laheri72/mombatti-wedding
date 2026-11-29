import { useEffect, useState } from "react";
import { m } from "motion/react";
import card2BgSrc from "../assets/card/web/backgrounds/card-2-invitation.webp";
import fmMonogramSrc from "../assets/card/web/calligraphy/fm-monogram.webp";
import { Button } from "../components/Button";
import { Flourish } from "../components/Flourish";
import { SceneCardLayer } from "../components/SceneCardLayer";
import { wedding } from "../data/wedding";
import {
  ApiRequestError,
  TOKEN_RE,
  fetchGuest,
  generateSubmissionId,
  submitRsvp,
  type GuestInfo,
  type RsvpPayload,
  type StatsConfig,
} from "../lib/api";
import type { MotionTier } from "../lib/motionTier";
import { formatIstDate, formatIstWeekday, getWeddingPageState } from "../lib/time";

const PAGE_LOAD_MS = Date.now();

interface RSVPProps {
  config: StatsConfig;
  motionTier: MotionTier;
  onRsvpConfirmed?: () => void;
}

export default function RSVP({ config, motionTier, onRsvpConfirmed }: RSVPProps) {
  const initialToken =
    typeof window !== "undefined"
      ? (new URLSearchParams(window.location.search).get("g") ?? "").trim()
      : "";

  const [inviteCode] = useState(initialToken);
  const [guest, setGuest] = useState<GuestInfo | null>(null);
  const [guestLoading, setGuestLoading] = useState(() => Boolean(initialToken));
  const [tokenInvalid, setTokenInvalid] = useState(false);

  const [savedStatus, setSavedStatus] = useState<"yes" | "no" | null>(null);
  const [editing, setEditing] = useState(false);
  const [justSubmittedYes, setJustSubmittedYes] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<"yes" | "no" | null>(null);
  const [submissionId, setSubmissionId] = useState(() => generateSubmissionId());
  const [submitError, setSubmitError] = useState<{
    message: string;
    retryable: boolean;
    failedStatus: "yes" | "no";
  } | null>(null);

  const isClosed = !config.rsvpOpen || getWeddingPageState() === "after-event";
  const mainEvent = wedding.events.find((e) => e.id === wedding.mainEventId);

  useEffect(() => {
    if (!inviteCode) return;

    if (!TOKEN_RE.test(inviteCode)) {
      setGuestLoading(false);
      setTokenInvalid(true);
      return;
    }

    let cancelled = false;
    setGuestLoading(true);
    setTokenInvalid(false);

    fetchGuest(inviteCode)
      .then((info) => {
        if (cancelled) return;
        if (!info) {
          setTokenInvalid(true);
          return;
        }
        setGuest(info);
        if (info.currentStatus === "yes" || info.currentStatus === "no") {
          setSavedStatus(info.currentStatus);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTokenInvalid(true);
        }
      })
      .finally(() => {
        if (!cancelled) setGuestLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [inviteCode]);

  async function handleRespond(choice: "yes" | "no") {
    if (!guest || submitting) return;

    setSubmitting(true);
    setPendingStatus(choice);
    setSubmitError(null);

    const payload: RsvpPayload = {
      inviteCode,
      status: choice,
      name: guest.displayName,
      adults: choice === "yes" ? 1 : 0,
      kids: 0,
      events:
        choice === "yes"
          ? { e1: false, e2: false, e3: true }
          : { e1: false, e2: false, e3: false },
      consent: true,
      website: "",
      elapsedMs:
        typeof performance !== "undefined"
          ? Math.max(Math.round(performance.now()), Date.now() - PAGE_LOAD_MS)
          : Math.max(0, Date.now() - PAGE_LOAD_MS),
      submissionId,
      source: "web",
    };

    try {
      await submitRsvp(payload);
      setSavedStatus(choice);
      setEditing(false);
      setJustSubmittedYes(choice === "yes");
      setSubmissionId(generateSubmissionId());
      onRsvpConfirmed?.();
    } catch (err) {
      const retryable = err instanceof ApiRequestError ? err.retryable : true;
      const message = err instanceof Error ? err.message : wedding.copy.rsvpOffline;
      setSubmitError({ message, retryable, failedStatus: choice });
    } finally {
      setSubmitting(false);
      setPendingStatus(null);
    }
  }

  return (
    <section
      id="rsvp"
      aria-labelledby="rsvp-heading"
      className="relative overflow-hidden bg-[var(--parchment-card)] px-4 py-14 text-[var(--ink)] sm:px-8 sm:py-18"
    >
      <SceneCardLayer imageSrc={card2BgSrc} />

      <div className="relative z-10 mx-auto max-w-[600px] rounded-xl bg-[var(--parchment-100)]/92 p-6 text-center shadow-sm backdrop-blur-[2px] sm:p-10">
        <p className="font-display text-xs font-semibold tracking-[0.2em] uppercase text-[var(--ruby-800)]">
          {wedding.copy.rsvpCta}
        </p>
        <h2
          id="rsvp-heading"
          className="mt-2 font-heading text-3xl font-semibold italic text-[var(--ruby-900)] sm:text-4xl"
        >
          {wedding.copy.rsvpHeading}
        </h2>
        <Flourish className="mt-1" />

        {/* Read-only view when opened without ?g=TOKEN */}
        {!inviteCode ? (
          <div className="mt-4 space-y-3 text-base text-[var(--ink)]">
            <p>
              Kindly reply using the personal invitation link sent to you on WhatsApp.
            </p>
            {wedding.hostWhatsApp ? (
              <p className="text-sm text-[var(--muted-ink)]">
                Need help?{" "}
                <a
                  href={`https://wa.me/${wedding.hostWhatsApp.digits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[var(--ruby-800)] underline underline-offset-4"
                >
                  Message us on WhatsApp ({wedding.hostWhatsApp.display})
                </a>
              </p>
            ) : null}
          </div>
        ) : guestLoading ? (
          <p className="mt-4 text-sm text-[var(--muted-ink)]">Checking your invitation link…</p>
        ) : tokenInvalid || !guest ? (
          <div role="alert" className="mt-4 space-y-2 text-base text-[var(--ink)]">
            <p className="font-semibold text-[var(--ruby-800)]">
              This personal invitation link is invalid or inactive.
            </p>
            {wedding.hostWhatsApp ? (
              <p className="text-sm text-[var(--muted-ink)]">
                Please contact the family on{" "}
                <a
                  href={`https://wa.me/${wedding.hostWhatsApp.digits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[var(--ruby-800)] underline underline-offset-4"
                >
                  WhatsApp ({wedding.hostWhatsApp.display})
                </a>
                .
              </p>
            ) : null}
          </div>
        ) : isClosed ? (
          <p className="mt-4 text-base text-[var(--ink)]">{wedding.copy.rsvpClosed}</p>
        ) : savedStatus && !editing ? (
          <div className="mt-5">
            <div className="relative mx-auto inline-flex items-center justify-center">
              {justSubmittedYes && motionTier === "full" ? (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                  {[
                    { tx: "-44px", ty: "-34px", bg: "#C09A4A" },
                    { tx: "46px", ty: "-30px", bg: "#901B32" },
                    { tx: "-52px", ty: "14px", bg: "#D9BB7D" },
                    { tx: "54px", ty: "18px", bg: "#C09A4A" },
                  ].map((c, idx) => (
                    <span
                      key={idx}
                      style={
                        { "--tx": c.tx, "--ty": c.ty, backgroundColor: c.bg } as Record<
                          string,
                          string
                        >
                      }
                      className="confetti-speck absolute top-1/2 left-1/2 h-2 w-2 rounded-full"
                    />
                  ))}
                </div>
              ) : null}
              <m.div
                initial={motionTier === "full" ? { scale: 1.25, opacity: 0 } : false}
                animate={motionTier === "full" ? { scale: 1, opacity: 1 } : undefined}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="inline-flex h-16 w-16 items-center justify-center rounded-full border-2 border-[var(--gold-500)] bg-[var(--parchment-card)] p-2 shadow-md"
              >
                <img
                  src={fmMonogramSrc}
                  alt={`${wedding.monogram} monogram`}
                  width={384}
                  height={151}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full object-contain"
                />
              </m.div>
            </div>

            <p className="mt-4 font-heading text-2xl font-semibold italic text-[var(--ruby-900)]">
              {savedStatus === "yes"
                ? `Shukran, ${guest.displayName}!`
                : wedding.copy.rsvpNoHelper}
            </p>
            <p className="mt-1 text-sm text-[var(--muted-ink)]">
              Your response:{" "}
              <span className="font-semibold text-[var(--ruby-800)]">
                {savedStatus === "yes" ? wedding.copy.rsvpYes : wedding.copy.rsvpNo}
              </span>
            </p>

            <div className="mt-5 flex justify-center">
              <Button variant="secondary" onClick={() => setEditing(true)}>
                Change response
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <p className="font-heading text-2xl font-semibold italic text-[var(--ruby-900)] sm:text-3xl">
              Assalamo Alaikum, {guest.displayName}
            </p>
            <p className="mt-1.5 text-sm font-medium text-[var(--muted-ink)]">
              {formatIstWeekday(wedding.mainDateIso)}, {formatIstDate(wedding.mainDateIso)}
              {mainEvent?.ribbon ? ` · ${mainEvent.ribbon}` : ""}
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Button
                variant="primary"
                disabled={submitting}
                onClick={() => void handleRespond("yes")}
                className="w-full py-3 text-base"
              >
                {submitting && pendingStatus === "yes" ? "Saving…" : wedding.copy.rsvpYes}
              </Button>
              <Button
                variant="secondary"
                disabled={submitting}
                onClick={() => void handleRespond("no")}
                className="w-full py-3 text-base"
              >
                {submitting && pendingStatus === "no" ? "Saving…" : wedding.copy.rsvpNo}
              </Button>
            </div>

            {editing && savedStatus ? (
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="mt-4 inline-flex min-h-12 cursor-pointer items-center px-3 text-sm font-medium text-[var(--muted-ink)] underline underline-offset-4"
              >
                Cancel
              </button>
            ) : null}

            {submitError ? (
              <div
                role="alert"
                className="mt-5 rounded-md border border-[var(--ruby-700)] bg-[var(--parchment-200)] p-4 text-left text-sm text-[var(--ink)]"
              >
                <p className="font-semibold text-[var(--ruby-800)]">{submitError.message}</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  {submitError.retryable ? (
                    <Button
                      variant="primary"
                      onClick={() => void handleRespond(submitError.failedStatus)}
                    >
                      Try again
                    </Button>
                  ) : null}
                  {wedding.hostWhatsApp ? (
                    <a
                      href={`https://wa.me/${wedding.hostWhatsApp.digits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-12 items-center rounded-md border border-[var(--gold-600)] bg-[var(--parchment-100)] px-4 font-semibold text-[var(--ruby-800)]"
                    >
                      WhatsApp ({wedding.hostWhatsApp.display})
                    </a>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
