import { wedding } from "../data/wedding";

export function GroomMessage() {
  return (
    <section
      id="message"
      aria-labelledby="message-heading"
      className="mx-auto max-w-[680px] px-4 py-8"
    >
      <div className="rounded border border-[var(--gold-300)] bg-[var(--parchment-100)] p-6">
        <h2 id="message-heading" className="font-heading text-2xl italic text-[var(--ruby-800)]">
          {wedding.groom.name}
        </h2>
        <div className="mt-3 space-y-2 text-base text-[var(--ink)]">
          {wedding.groomMessage.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </div>
      </div>
    </section>
  );
}
