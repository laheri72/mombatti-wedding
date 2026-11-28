import { useEffect, useMemo, useState, type FormEvent } from "react";
import { m } from "motion/react";
import card2BgSrc from "../assets/card/web/backgrounds/card-2-invitation.webp";
import fmMonogramSrc from "../assets/card/web/calligraphy/fm-monogram.webp";
import { Button } from "../components/Button";
import { Flourish } from "../components/Flourish";
import { Gem } from "../components/Gem";
import { SceneCardLayer } from "../components/SceneCardLayer";
import { wedding, type EventId } from "../data/wedding";
import type { MotionTier } from "../lib/motionTier";
import {
  ApiRequestError,
  TOKEN_RE,
  fetchGuest,
  submitRsvp,
  type GuestInfo,
  type RsvpPayload,
  type RsvpSuccessResponse,
  type StatsConfig,
} from "../lib/api";
import { buildAllEventsIcs, downloadIcsFile } from "../lib/calendar";
import {
  clearTempDraft,
  generateSubmissionId,
  loadTempDraft,
  saveTempDraft,
} from "../lib/draftStorage";
import {
  COUNTRY_DIAL_CODES,
  DEFAULT_MAX_PARTY,
  createRsvpSchema,
  normalizePhoneToE164,
  type RsvpFormValues,
} from "../lib/rsvpSchema";
import {
  formatIstDate,
  formatIstTime,
  formatIstWeekday,
  getWeddingPageState,
} from "../lib/time";

const PAGE_LOAD_MS = Date.now();

const ALL_EVENT_IDS: readonly EventId[] = ["e1", "e2", "e3"];

interface RSVPProps {
  config: StatsConfig;
  motionTier: MotionTier;
  onRsvpConfirmed?: () => void;
}

const STEPS = [
  { num: 1, label: "Who" },
  { num: 2, label: "Functions" },
  { num: 3, label: "Wish" },
] as const;

function buildDefaultValues(allowed: readonly EventId[]): RsvpFormValues {
  return {
    name: "",
    countryCode: "+91",
    phone: "",
    status: "yes",
    events: {
      e1: allowed.includes("e1"),
      e2: allowed.includes("e2"),
      e3: allowed.includes("e3"),
    },
    adults: 2,
    kids: 0,
    partyNames: "",
    city: "",
    arrival: "",
    message: "",
    showOnWall: false,
    consent: false,
  };
}

function buildWhatsAppFallbackUrl(values: RsvpFormValues, inviteCode: string): string {
  const selectedNames = wedding.events
    .filter((ev) => values.events[ev.id])
    .map((ev) => ev.name)
    .join(", ");

  const lines = [
    `Assalamo Alaikum — RSVP for ${wedding.siteTitle}`,
    `Name: ${values.name.trim() || "Guest"}`,
    `WhatsApp: ${normalizePhoneToE164(values.phone, values.countryCode) ?? `${values.countryCode} ${values.phone}`}`,
    `Status: ${values.status.toUpperCase()}`,
    ...(values.status !== "no"
      ? [
          `Functions: ${selectedNames || "None"}`,
          `Guests: ${values.adults} adults, ${values.kids} children`,
        ]
      : []),
    ...(values.city.trim() ? [`City: ${values.city.trim()}`] : []),
    ...(values.message.trim() ? [`Wish: ${values.message.trim()}`] : []),
    ...(inviteCode ? [`Code: ${inviteCode}`] : []),
  ];

  return `https://wa.me/${wedding.hostWhatsApp.digits}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export default function RSVP({ config, motionTier, onRsvpConfirmed }: RSVPProps) {
  const pageState = getWeddingPageState();
  const isClosed = !config.rsvpOpen || pageState === "after-event";

  const [inviteCode, setInviteCode] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    return (new URLSearchParams(window.location.search).get("g") ?? "").trim();
  });
  const [guestLoading, setGuestLoading] = useState<boolean>(false);
  const [guest, setGuest] = useState<GuestInfo | null>(null);
  const [tokenInvalid, setTokenInvalid] = useState<boolean>(false);

  const allowedEvents = useMemo<readonly EventId[]>(
    () => (guest ? guest.allowedEvents : ALL_EVENT_IDS),
    [guest],
  );
  const maxParty = guest ? guest.maxParty : DEFAULT_MAX_PARTY;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [values, setValues] = useState<RsvpFormValues>(() => buildDefaultValues(ALL_EVENT_IDS));
  const [honeypot, setHoneypot] = useState<string>("");
  const [isEdit, setIsEdit] = useState<boolean>(false);
  const [submissionId, setSubmissionId] = useState<string>(() => generateSubmissionId());
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<{
    message: string;
    retryable: boolean;
    savedLocally: boolean;
  } | null>(null);
  const [receipt, setReceipt] = useState<{
    response: RsvpSuccessResponse;
    submittedValues: RsvpFormValues;
  } | null>(null);

  // Restore any non-expired temporary draft on mount
  useEffect(() => {
    const draft = loadTempDraft();
    if (!draft) return;
    if (!inviteCode || draft.inviteCode === inviteCode) {
      setValues(draft.values);
      setSubmissionId(draft.submissionId);
      setIsEdit(draft.isEdit);
      setSubmitError({
        message: "You have an unsent draft saved temporarily on this device. Review and send when ready.",
        retryable: true,
        savedLocally: true,
      });
    }
  }, [inviteCode]);

  // Token lookup when ?g= is present
  useEffect(() => {
    if (!inviteCode) {
      setGuest(null);
      setTokenInvalid(false);
      return;
    }

    if (!TOKEN_RE.test(inviteCode)) {
      setGuest(null);
      setTokenInvalid(true);
      return;
    }

    let cancelled = false;
    setGuestLoading(true);
    setTokenInvalid(false);

    fetchGuest(inviteCode)
      .then((res) => {
        if (cancelled) return;
        if (!res) {
          setGuest(null);
          setTokenInvalid(true);
          return;
        }
        setGuest(res);
        setTokenInvalid(false);
        setValues((prev) => ({
          ...prev,
          name: prev.name || res.displayName,
          adults: Math.min(prev.adults, Math.max(1, res.maxParty)),
          kids: Math.min(prev.kids, Math.max(0, res.maxParty - Math.min(prev.adults, res.maxParty))),
          events: {
            e1: res.allowedEvents.includes("e1") ? prev.events.e1 : false,
            e2: res.allowedEvents.includes("e2") ? prev.events.e2 : false,
            e3: res.allowedEvents.includes("e3") ? prev.events.e3 : false,
          },
        }));
      })
      .catch(() => {
        if (cancelled) return;
        // Network issue checking token — keep generic form without falsely declaring invalid
      })
      .finally(() => {
        if (!cancelled) setGuestLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [inviteCode]);

  const schema = useMemo(
    () => createRsvpSchema({ maxParty, allowedEvents }),
    [maxParty, allowedEvents],
  );

  function updateField<K extends keyof RsvpFormValues>(key: K, val: RsvpFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: val }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function handleStatusChange(nextStatus: "yes" | "maybe" | "no") {
    setValues((prev) => {
      if (nextStatus === "no") {
        return {
          ...prev,
          status: "no",
          adults: 0,
          kids: 0,
          events: { e1: false, e2: false, e3: false },
        };
      }
      const hasAnyEvent = ALL_EVENT_IDS.some((id) => prev.events[id] && allowedEvents.includes(id));
      return {
        ...prev,
        status: nextStatus,
        adults: prev.adults < 1 ? 1 : prev.adults,
        events: hasAnyEvent
          ? prev.events
          : {
              e1: allowedEvents.includes("e1"),
              e2: allowedEvents.includes("e2"),
              e3: allowedEvents.includes("e3"),
            },
      };
    });
    setFieldErrors({});
  }

  function validateStep1(): boolean {
    const errors: Record<string, string> = {};
    const nameTrimmed = values.name.trim();
    if (nameTrimmed.length < 2 || nameTrimmed.length > 80) {
      errors.name = "Please enter your name (2–80 characters).";
    }
    if (!normalizePhoneToE164(values.phone, values.countryCode)) {
      errors.phone =
        values.countryCode === "+91"
          ? "Please enter a valid 10-digit Indian WhatsApp number (or include +country code)."
          : "Please enter a valid WhatsApp number with country code.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function validateStep2(): boolean {
    if (values.status === "no") return true;
    const errors: Record<string, string> = {};
    const anyAllowedSelected = allowedEvents.some((id) => values.events[id]);
    if (!anyAllowedSelected) {
      errors.events = "Please select at least one function.";
    }
    if (!Number.isInteger(values.adults) || values.adults < 1) {
      errors.adults = "At least 1 adult is required.";
    }
    if (!Number.isInteger(values.kids) || values.kids < 0) {
      errors.kids = "Children cannot be negative.";
    }
    if (values.adults + values.kids > maxParty) {
      errors.adults = `Total guests (adults + children) cannot exceed ${maxParty} for this invitation.`;
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleNextFromStep1() {
    if (!validateStep1()) return;
    setStep(values.status === "no" ? 3 : 2);
  }

  function handleNextFromStep2() {
    if (!validateStep2()) return;
    setStep(3);
  }

  async function performSubmit() {
    const normalizedPhone = normalizePhoneToE164(values.phone, values.countryCode);
    const cleanedValues: RsvpFormValues = {
      ...values,
      adults: values.status === "no" ? 0 : values.adults,
      kids: values.status === "no" ? 0 : values.kids,
      events:
        values.status === "no"
          ? { e1: false, e2: false, e3: false }
          : {
              e1: allowedEvents.includes("e1") && values.events.e1,
              e2: allowedEvents.includes("e2") && values.events.e2,
              e3: allowedEvents.includes("e3") && values.events.e3,
            },
      showOnWall: config.wishesWallEnabled ? values.showOnWall : false,
    };

    const parsed = schema.safeParse(cleanedValues);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      if (errs.name || errs.phone) setStep(1);
      else if (errs.events || errs.adults || errs.kids) setStep(2);
      return;
    }

    if (!normalizedPhone) return;

    const payload: RsvpPayload = {
      inviteCode: tokenInvalid ? "" : inviteCode,
      name: cleanedValues.name.trim(),
      phone: normalizedPhone,
      countryCode: cleanedValues.countryCode,
      status: cleanedValues.status,
      events: cleanedValues.events,
      adults: cleanedValues.adults,
      kids: cleanedValues.kids,
      partyNames: cleanedValues.partyNames.trim(),
      city: cleanedValues.city.trim(),
      arrival: cleanedValues.arrival.trim(),
      message: cleanedValues.message.trim(),
      showOnWall: cleanedValues.showOnWall,
      consent: true,
      website: honeypot,
      elapsedMs:
        typeof performance !== "undefined"
          ? Math.max(Math.round(performance.now()), Date.now() - PAGE_LOAD_MS)
          : Math.max(0, Date.now() - PAGE_LOAD_MS),
      submissionId,
      source: "web",
    };

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      const savedLocally = saveTempDraft({
        values: cleanedValues,
        inviteCode: payload.inviteCode,
        submissionId,
        isEdit,
      });
      setSubmitError({
        message: wedding.copy.rsvpOffline,
        retryable: true,
        savedLocally,
      });
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await submitRsvp(payload);
      clearTempDraft();
      setReceipt({ response, submittedValues: cleanedValues });
      onRsvpConfirmed?.();
    } catch (err) {
      const retryable = err instanceof ApiRequestError ? err.retryable : true;
      const message =
        err instanceof Error ? err.message : wedding.copy.rsvpOffline;
      const savedLocally = retryable
        ? saveTempDraft({
            values: cleanedValues,
            inviteCode: payload.inviteCode,
            submissionId,
            isEdit,
          })
        : false;
      setSubmitError({ message, retryable, savedLocally });
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void performSubmit();
  }

  function handleStartEdit() {
    if (!receipt) return;
    setValues(receipt.submittedValues);
    setReceipt(null);
    setSubmitError(null);
    setIsEdit(true);
    setSubmissionId(generateSubmissionId());
    setStep(1);
  }

  const totalGuests = values.adults + values.kids;
  const remainingPlaces = Math.max(0, maxParty - totalGuests);

  if (isClosed) {
    return (
      <section
        id="rsvp"
        aria-labelledby="rsvp-heading"
        className="relative overflow-hidden bg-[var(--parchment-card)] px-4 py-14 text-[var(--ink)] sm:px-8 sm:py-18"
      >
        <SceneCardLayer imageSrc={card2BgSrc} />
        <div className="relative z-10 mx-auto max-w-[640px] rounded-lg bg-[var(--parchment-100)]/90 p-6 text-center shadow-sm backdrop-blur-[2px] sm:p-8">
          <h2
            id="rsvp-heading"
            className="font-heading text-3xl font-semibold italic text-[var(--ruby-900)]"
          >
            {wedding.copy.rsvpHeading}
          </h2>
          <p className="mt-3 text-base text-[var(--ink)]">{wedding.copy.rsvpClosed}</p>
          <a
            href={`https://wa.me/${wedding.hostWhatsApp.digits}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex min-h-12 items-center justify-center rounded-md border border-[var(--gold-500)] bg-[var(--ruby-800)] px-5 py-2.5 text-sm font-semibold text-[var(--parchment-100)]"
          >
            WhatsApp Family ({wedding.hostWhatsApp.display})
          </a>
        </div>
      </section>
    );
  }

  if (receipt) {
    const { submittedValues, response } = receipt;
    const selectedEventNames = wedding.events
      .filter((ev) => submittedValues.events[ev.id])
      .map((ev) => ev.name);

    return (
      <section
        id="rsvp"
        aria-labelledby="rsvp-heading"
        className="relative overflow-hidden bg-[var(--parchment-card)] px-4 py-14 text-[var(--ink)] sm:px-8 sm:py-18"
      >
        <SceneCardLayer imageSrc={card2BgSrc} />
        <div className="relative z-10 mx-auto max-w-[640px] rounded-lg bg-[var(--parchment-100)]/90 p-6 text-center backdrop-blur-[2px] sm:p-8">
          <div className="relative mx-auto inline-flex items-center justify-center">
            {motionTier === "full" ? (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                {[
                  { tx: "-44px", ty: "-34px", bg: "#C09A4A" },
                  { tx: "46px", ty: "-30px", bg: "#901B32" },
                  { tx: "-52px", ty: "14px", bg: "#D9BB7D" },
                  { tx: "54px", ty: "18px", bg: "#C09A4A" },
                  { tx: "-24px", ty: "-50px", bg: "#901B32" },
                  { tx: "28px", ty: "-48px", bg: "#D9BB7D" },
                ].map((c, idx) => (
                  <span
                    key={idx}
                    style={
                      {
                        "--tx": c.tx,
                        "--ty": c.ty,
                        backgroundColor: c.bg,
                      } as Record<string, string>
                    }
                    className="confetti-speck absolute top-1/2 left-1/2 h-2 w-2 rounded-full"
                  />
                ))}
              </div>
            ) : null}
            <m.div
              initial={motionTier === "full" ? { scale: 1.35, opacity: 0 } : false}
              animate={motionTier === "full" ? { scale: 1, opacity: 1 } : undefined}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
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
          <h2
            id="rsvp-heading"
            className="mt-4 font-heading text-3xl font-semibold italic text-[var(--ruby-900)]"
          >
            {submittedValues.status === "no"
              ? wedding.copy.rsvpNoHelper
              : wedding.copy.rsvpSuccess}
          </h2>
          <p className="mt-1 text-sm text-[var(--muted-ink)]">
            {response.mode === "updated" ? "Your existing reply was updated." : "Reply confirmed."}
          </p>

          <dl className="mx-auto mt-5 max-w-md space-y-2 rounded-md border border-[var(--gold-300)] bg-[var(--parchment-200)] p-4 text-left text-sm">
            <div className="flex justify-between gap-2">
              <dt className="font-medium text-[var(--muted-ink)]">Household</dt>
              <dd className="font-semibold text-[var(--ink)]">{submittedValues.name}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-medium text-[var(--muted-ink)]">Status</dt>
              <dd className="font-semibold text-[var(--ruby-800)]">
                {submittedValues.status === "yes"
                  ? wedding.copy.rsvpYes
                  : submittedValues.status === "maybe"
                    ? wedding.copy.rsvpMaybe
                    : wedding.copy.rsvpNo}
              </dd>
            </div>
            {submittedValues.status !== "no" ? (
              <>
                <div className="flex justify-between gap-2">
                  <dt className="font-medium text-[var(--muted-ink)]">Party</dt>
                  <dd className="font-semibold text-[var(--ink)]">
                    {submittedValues.adults} adults, {submittedValues.kids} children
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="font-medium text-[var(--muted-ink)]">Functions</dt>
                  <dd className="text-right font-semibold text-[var(--ink)]">
                    {selectedEventNames.join(", ")}
                  </dd>
                </div>
              </>
            ) : null}
          </dl>

          {submittedValues.showOnWall && submittedValues.message ? (
            <p className="mt-4 rounded border border-[var(--gold-300)] bg-[var(--parchment-card)] px-4 py-2 text-sm text-[var(--ruby-800)]">
              Your wish has been saved and will appear publicly once reviewed by the family.
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="secondary" onClick={handleStartEdit}>
              Edit my reply
            </Button>
            {submittedValues.status !== "no" ? (
              <Button
                variant="primary"
                onClick={() =>
                  downloadIcsFile(
                    "mohammed-weds-fatema-programme.ics",
                    buildAllEventsIcs({ siteUrl: window.location.origin }),
                  )
                }
              >
                Add to calendar (.ics)
              </Button>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="rsvp"
      aria-labelledby="rsvp-heading"
      className="relative overflow-hidden bg-[var(--parchment-card)] px-4 py-14 text-[var(--ink)] sm:px-8 sm:py-18"
    >
      <SceneCardLayer imageSrc={card2BgSrc} />
      <div className="relative z-10 mx-auto max-w-[640px] rounded-xl bg-[var(--parchment-100)]/90 p-5 shadow-sm backdrop-blur-[2px] sm:p-8">
        <div className="text-center">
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
          {guest ? (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--gold-500)] bg-[var(--parchment-card)] px-3.5 py-1 text-xs font-semibold text-[var(--ruby-800)]">
              <Gem size={12} />
              Invited household: {guest.displayName} (max {guest.maxParty})
            </p>
          ) : null}
        </div>

        {guestLoading ? (
          <p className="mt-4 text-center text-sm text-[var(--muted-ink)]">
            Checking your invitation link…
          </p>
        ) : null}

        {tokenInvalid ? (
          <div
            role="alert"
            className="mt-4 rounded-md border border-[var(--ruby-700)] bg-[var(--parchment-200)] p-4 text-sm text-[var(--ink)]"
          >
            <p className="font-semibold text-[var(--ruby-800)]">
              This invitation link is invalid or inactive.
            </p>
            <p className="mt-1">
              You can contact the family on{" "}
              <a
                href={`https://wa.me/${wedding.hostWhatsApp.digits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--ruby-800)] underline"
              >
                WhatsApp ({wedding.hostWhatsApp.display})
              </a>{" "}
              or continue with a general RSVP.
            </p>
            <Button
              variant="secondary"
              onClick={() => {
                setInviteCode("");
                setTokenInvalid(false);
              }}
              className="mt-3"
            >
              Continue with general RSVP
            </Button>
          </div>
        ) : null}

        {/* 3-step indicator */}
        <ol className="mt-6 grid grid-cols-3 gap-2 border-y border-[var(--gold-300)] py-3 text-center">
          {STEPS.map((s) => {
            const active = step === s.num;
            const done = step > s.num || (s.num === 2 && values.status === "no" && step === 3);
            return (
              <li
                key={s.num}
                aria-current={active ? "step" : undefined}
                className={`flex flex-col items-center gap-1 text-xs font-semibold tracking-wide uppercase ${
                  active
                    ? "text-[var(--ruby-900)]"
                    : done
                      ? "text-[var(--gold-800)]"
                      : "text-[var(--muted-ink)]"
                }`}
              >
                <Gem size={16} className={active ? "scale-110" : "opacity-60"} />
                <span>
                  {s.num}. {s.label}
                  {done ? " ✓" : ""}
                </span>
              </li>
            );
          })}
        </ol>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          {/* Honeypot anti-bot field (hidden from assistive tech and users) */}
          <div className="hidden" aria-hidden="true">
            <input
              id="rsvp-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-label="Leave blank"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          {step === 1 ? (
            <div className="space-y-4">
              <div>
                <label htmlFor="rsvp-name" className="block text-sm font-semibold text-[var(--ink)]">
                  Household or full name
                </label>
                <input
                  id="rsvp-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={80}
                  value={values.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  className="mt-1.5 min-h-12 w-full rounded-md border border-[var(--gold-600)] bg-white px-3.5 py-2 text-base text-[var(--ink)]"
                  placeholder="e.g. Ali Bhai & family"
                />
                {fieldErrors.name ? (
                  <p role="alert" className="mt-1 text-sm font-medium text-[var(--ruby-800)]">
                    {fieldErrors.name}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="rsvp-phone"
                  className="block text-sm font-semibold text-[var(--ink)]"
                >
                  WhatsApp number
                </label>
                <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-[180px_1fr]">
                  <select
                    aria-label="Country code"
                    value={values.countryCode}
                    onChange={(e) => updateField("countryCode", e.target.value)}
                    className="min-h-12 rounded-md border border-[var(--gold-600)] bg-white px-3 py-2 text-base text-[var(--ink)]"
                  >
                    {COUNTRY_DIAL_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    id="rsvp-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    required
                    value={values.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    className="min-h-12 w-full rounded-md border border-[var(--gold-600)] bg-white px-3.5 py-2 text-base text-[var(--ink)]"
                    placeholder={values.countryCode === "+91" ? "98765 43210" : "Phone number"}
                  />
                </div>
                <p className="mt-1 text-xs text-[var(--muted-ink)]">
                  Used only to identify/update your household reply and help the family plan.
                </p>
                {fieldErrors.phone ? (
                  <p role="alert" className="mt-1 text-sm font-medium text-[var(--ruby-800)]">
                    {fieldErrors.phone}
                  </p>
                ) : null}
              </div>

              <fieldset>
                <legend className="text-sm font-semibold text-[var(--ink)]">
                  Will you be joining us?
                </legend>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                  {(
                    [
                      { value: "yes", label: wedding.copy.rsvpYes },
                      { value: "maybe", label: wedding.copy.rsvpMaybe },
                      { value: "no", label: wedding.copy.rsvpNo },
                    ] as const
                  ).map((opt) => {
                    const selected = values.status === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-center text-sm font-semibold transition-colors ${
                          selected
                            ? "border-[var(--gold-500)] bg-[var(--ruby-800)] text-[var(--parchment-100)]"
                            : "border-[var(--gold-600)] bg-[var(--parchment-200)] text-[var(--ruby-900)] hover:bg-[var(--parchment-300)]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="status"
                          value={opt.value}
                          checked={selected}
                          onChange={() => handleStatusChange(opt.value)}
                          className="sr-only"
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="flex justify-end pt-2">
                <Button variant="primary" onClick={handleNextFromStep1}>
                  {values.status === "no" ? "Continue to Wish" : "Continue to Functions"}
                </Button>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-5">
              <fieldset>
                <legend className="text-sm font-semibold text-[var(--ink)]">
                  Which functions will your household attend?
                </legend>
                <p className="mt-1 text-xs text-[var(--muted-ink)]">
                  Selected functions apply to your whole submitted household party.
                </p>
                <div className="mt-3 space-y-2.5">
                  {wedding.events
                    .filter((ev) => allowedEvents.includes(ev.id))
                    .map((ev) => {
                      const checked = values.events[ev.id];
                      return (
                        <label
                          key={ev.id}
                          className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-md border p-3.5 transition-colors ${
                            checked
                              ? "border-2 border-[var(--ruby-800)] bg-[var(--parchment-card)]"
                              : "border-[var(--gold-500)] bg-white hover:bg-[var(--parchment-200)]"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setValues((prev) => ({
                                ...prev,
                                events: { ...prev.events, [ev.id]: e.target.checked },
                              }));
                              setFieldErrors((prev) => {
                                const next = { ...prev };
                                delete next.events;
                                return next;
                              });
                            }}
                            className="mt-1 h-5 w-5 accent-[var(--ruby-800)]"
                          />
                          <div className="flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-heading text-xl font-semibold italic text-[var(--ruby-900)]">
                                {ev.name}
                              </span>
                              {ev.ribbon ? (
                                <span className="rounded-full bg-[var(--ruby-800)] px-2 py-0.5 text-xs font-semibold uppercase text-[var(--parchment-100)]">
                                  {ev.ribbon}
                                </span>
                              ) : null}
                            </div>
                            <p className="text-sm text-[var(--muted-ink)]">
                              {formatIstWeekday(ev.startsAt)}, {formatIstDate(ev.startsAt)} ·{" "}
                              {formatIstTime(ev.startsAt)} IST
                            </p>
                          </div>
                        </label>
                      );
                    })}
                </div>
                {fieldErrors.events ? (
                  <p role="alert" className="mt-1 text-sm font-medium text-[var(--ruby-800)]">
                    {fieldErrors.events}
                  </p>
                ) : null}
              </fieldset>

              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--ink)]">Household size</span>
                  <span className="text-xs font-semibold text-[var(--ruby-800)]">
                    Total: {totalGuests} of {maxParty} max ({remainingPlaces} remaining)
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="rsvp-adults" className="block text-sm text-[var(--ink)]">
                      Adults
                    </label>
                    <input
                      id="rsvp-adults"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={maxParty}
                      value={values.adults}
                      onChange={(e) => {
                        const n = Math.max(0, Number.parseInt(e.target.value || "0", 10) || 0);
                        updateField("adults", n);
                      }}
                      className="mt-1 min-h-12 w-full rounded-md border border-[var(--gold-600)] bg-white px-3.5 py-2 text-base text-[var(--ink)]"
                    />
                  </div>
                  <div>
                    <label htmlFor="rsvp-kids" className="block text-sm text-[var(--ink)]">
                      Children
                    </label>
                    <input
                      id="rsvp-kids"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={maxParty}
                      value={values.kids}
                      onChange={(e) => {
                        const n = Math.max(0, Number.parseInt(e.target.value || "0", 10) || 0);
                        updateField("kids", n);
                      }}
                      className="mt-1 min-h-12 w-full rounded-md border border-[var(--gold-600)] bg-white px-3.5 py-2 text-base text-[var(--ink)]"
                    />
                  </div>
                </div>
                {fieldErrors.adults || fieldErrors.kids ? (
                  <p role="alert" className="mt-1 text-sm font-medium text-[var(--ruby-800)]">
                    {fieldErrors.adults ?? fieldErrors.kids}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="rsvp-city" className="block text-sm font-medium text-[var(--ink)]">
                    City (optional)
                  </label>
                  <input
                    id="rsvp-city"
                    type="text"
                    maxLength={60}
                    value={values.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    className="mt-1 min-h-12 w-full rounded-md border border-[var(--gold-600)] bg-white px-3.5 py-2 text-base text-[var(--ink)]"
                    placeholder="e.g. Indore"
                  />
                </div>
                <div>
                  <label
                    htmlFor="rsvp-arrival"
                    className="block text-sm font-medium text-[var(--ink)]"
                  >
                    Arrival note (optional)
                  </label>
                  <input
                    id="rsvp-arrival"
                    type="text"
                    maxLength={40}
                    value={values.arrival}
                    onChange={(e) => updateField("arrival", e.target.value)}
                    className="mt-1 min-h-12 w-full rounded-md border border-[var(--gold-600)] bg-white px-3.5 py-2 text-base text-[var(--ink)]"
                    placeholder="e.g. Morning 13 Jan"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="rsvp-party-names"
                  className="block text-sm font-medium text-[var(--ink)]"
                >
                  Names of family members attending (optional)
                </label>
                <input
                  id="rsvp-party-names"
                  type="text"
                  maxLength={300}
                  value={values.partyNames}
                  onChange={(e) => updateField("partyNames", e.target.value)}
                  className="mt-1 min-h-12 w-full rounded-md border border-[var(--gold-600)] bg-white px-3.5 py-2 text-base text-[var(--ink)]"
                  placeholder="Optional"
                />
              </div>

              <div className="flex flex-wrap justify-between gap-3 pt-2">
                <Button variant="secondary" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button variant="primary" onClick={handleNextFromStep2}>
                  Continue to Wish
                </Button>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-4">
              {values.status === "no" ? (
                <p className="rounded-md border border-[var(--gold-300)] bg-[var(--parchment-200)] p-3 text-sm text-[var(--ruby-800)]">
                  {wedding.copy.rsvpNoHelper}
                </p>
              ) : null}

              <div>
                <label
                  htmlFor="rsvp-message"
                  className="block text-sm font-semibold text-[var(--ink)]"
                >
                  Wish or Dua for the couple (optional)
                </label>
                <textarea
                  id="rsvp-message"
                  rows={3}
                  maxLength={280}
                  value={values.message}
                  onChange={(e) => updateField("message", e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[var(--gold-600)] bg-white p-3 text-base text-[var(--ink)]"
                  placeholder="Write a short dua or blessing..."
                />
                <p className="mt-1 text-right text-xs text-[var(--muted-ink)]">
                  {values.message.length}/280
                </p>
              </div>

              {config.wishesWallEnabled ? (
                <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-md border border-[var(--gold-300)] bg-[var(--parchment-200)] p-3 text-sm">
                  <input
                    type="checkbox"
                    checked={values.showOnWall}
                    onChange={(e) => updateField("showOnWall", e.target.checked)}
                    className="mt-0.5 h-5 w-5 accent-[var(--ruby-800)]"
                  />
                  <span>
                    Show my wish publicly (first name and city only, after family approval).
                  </span>
                </label>
              ) : null}

              <div>
                <label className="flex min-h-12 cursor-pointer items-start gap-3 text-sm font-medium text-[var(--ink)]">
                  <input
                    type="checkbox"
                    checked={values.consent}
                    onChange={(e) => updateField("consent", e.target.checked)}
                    className="mt-0.5 h-5 w-5 accent-[var(--ruby-800)]"
                  />
                  <span>Okay to save these details so the family can plan.</span>
                </label>
                {fieldErrors.consent ? (
                  <p role="alert" className="mt-1 text-sm font-medium text-[var(--ruby-800)]">
                    {fieldErrors.consent}
                  </p>
                ) : null}
              </div>

              {submitError ? (
                <div
                  role="alert"
                  className="rounded-md border border-[var(--ruby-700)] bg-[var(--parchment-card)] p-4 text-sm text-[var(--ink)]"
                >
                  <p className="font-semibold text-[var(--ruby-800)]">{submitError.message}</p>
                  {submitError.savedLocally ? (
                    <p className="mt-1 text-xs text-[var(--muted-ink)]">
                      Saved temporarily on this device only (expires in 2 hours) — not yet confirmed
                      by the server.
                    </p>
                  ) : null}
                  {submitError.retryable ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        variant="primary"
                        onClick={() => void performSubmit()}
                        disabled={submitting}
                      >
                        Retry sending
                      </Button>
                      <a
                        href={buildWhatsAppFallbackUrl(values, tokenInvalid ? "" : inviteCode)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-12 items-center rounded-md border border-[var(--gold-600)] bg-white px-4 text-sm font-semibold text-[var(--ruby-800)]"
                      >
                        Send via WhatsApp
                      </a>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div className="flex flex-wrap justify-between gap-3 pt-2">
                <Button
                  variant="secondary"
                  onClick={() => setStep(values.status === "no" ? 1 : 2)}
                  disabled={submitting}
                >
                  Back
                </Button>
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting ? "Sending…" : wedding.copy.rsvpSubmit}
                </Button>
              </div>
            </div>
          ) : null}
        </form>
      </div>
    </section>
  );
}
