import { Gem } from "../components/Gem";
import { wedding } from "../data/wedding";

const STEPS = [
  { num: 1, label: "Who" },
  { num: 2, label: "Functions" },
  { num: 3, label: "Wish" },
] as const;

/**
 * Static M3 RSVP placeholder; interactive form & /api/* submission are wired in M5.
 */
export default function RSVP() {
  return (
    <section
      id="rsvp"
      aria-labelledby="rsvp-heading"
      className="bg-ruby-tessellation px-3 py-10 text-[var(--parchment-100)] sm:px-6 sm:py-14"
    >
      <div className="mx-auto max-w-[680px] rounded-lg border-2 border-[var(--gold-500)] bg-[var(--parchment-100)] p-6 text-[var(--ink)] shadow-xl sm:p-8">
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
        </div>

        <ol className="mt-6 grid grid-cols-3 gap-2 border-y border-[var(--gold-300)] py-3 text-center">
          {STEPS.map((step) => (
            <li
              key={step.num}
              className="flex flex-col items-center gap-1 text-xs font-semibold tracking-wide uppercase text-[var(--ruby-800)]"
            >
              <Gem size={16} />
              <span>
                {step.num}. {step.label}
              </span>
            </li>
          ))}
        </ol>

        <div className="mt-6 rounded-md border border-[var(--gold-500)]/70 bg-[var(--parchment-200)] p-5 text-center">
          <p className="text-base font-medium text-[var(--ink)]">
            Household RSVP form will open here in Milestone M5.
          </p>
          <p className="mt-1 text-sm text-[var(--muted-ink)]">
            Supports open link or personalised invitation token, combined party-size limit, and
            reply editing.
          </p>
        </div>
      </div>
    </section>
  );
}
