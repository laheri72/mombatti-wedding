import { Gem } from "../components/Gem";
import { wedding } from "../data/wedding";

export function GroomMessage() {
  return (
    <section
      id="message"
      aria-labelledby="message-heading"
      className="px-3 py-6 sm:px-6 sm:py-10"
    >
      <div className="mx-auto max-w-[680px] overflow-hidden rounded-lg border-2 border-[var(--gold-500)] bg-[var(--parchment-100)] shadow-md">
        <div className="flex items-center justify-between border-b border-[var(--gold-500)]/60 bg-[var(--ruby-900)] px-5 py-3 text-[var(--parchment-100)]">
          <div className="flex items-center gap-2">
            <Gem size={16} />
            <h2 id="message-heading" className="font-heading text-xl italic text-[var(--gold-100)]">
              {wedding.groom.name}
            </h2>
          </div>
          <span className="font-display text-xs tracking-[0.15em] uppercase text-[var(--gold-300)]">
            Personal Note
          </span>
        </div>

        <div className="space-y-3 px-5 py-6 text-base leading-relaxed text-[var(--ink)] sm:px-8 sm:py-7 sm:text-lg">
          {wedding.groomMessage.map((line, index) => (
            <p
              key={index}
              className={
                index === 0 || index === 4
                  ? "font-semibold text-[var(--ruby-800)]"
                  : undefined
              }
            >
              {line}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
