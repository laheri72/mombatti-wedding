import { useEffect, useState, type FormEvent } from "react";
import { Button } from "../Button";
import type { AdminConfig } from "../../lib/api";

interface EventSettingsPanelProps {
  config: AdminConfig;
  saving: boolean;
  onSave: (patch: { rsvpOpen: boolean; banner: string }) => Promise<void>;
}

export function EventSettingsPanel({ config, saving, onSave }: EventSettingsPanelProps) {
  const [open, setOpen] = useState(false);
  const [rsvpOpen, setRsvpOpen] = useState(config.rsvpOpen);
  const [banner, setBanner] = useState(config.banner);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setRsvpOpen(config.rsvpOpen);
    setBanner(config.banner);
  }, [config.rsvpOpen, config.banner]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    try {
      await onSave({ rsvpOpen, banner });
      setNotice("Event settings saved.");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not save settings.");
    }
  }

  return (
    <section
      aria-labelledby="event-settings-heading"
      className="rounded-xl border border-[var(--gold-500)]/70 bg-[var(--parchment-card)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="event-settings-heading"
            className="font-heading text-xl font-semibold italic text-[var(--ruby-900)]"
          >
            Event Settings
          </h2>
          <p className="text-xs text-[var(--muted-ink)]">
            RSVP is currently{" "}
            <strong className="text-[var(--ruby-800)]">
              {config.rsvpOpen ? "Open" : "Closed"}
            </strong>
            {config.banner ? ` · Banner active: "${config.banner}"` : " · No public banner"}
          </p>
        </div>
        <Button variant="secondary" onClick={() => setOpen((v) => !v)} className="px-4 text-xs">
          {open ? "Hide Settings" : "Edit Settings"}
        </Button>
      </div>

      {open ? (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4 border-t border-[var(--gold-300)] pt-4">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--gold-300)] bg-white px-3.5 py-2.5">
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">Accepting RSVP Replies</p>
              <p className="text-xs text-[var(--muted-ink)]">
                Turn off close to the wedding day to lock responses on all links.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={rsvpOpen}
              onClick={() => setRsvpOpen((v) => !v)}
              className={`min-h-10 min-w-20 cursor-pointer rounded-full border px-3 text-xs font-semibold uppercase transition-colors ${
                rsvpOpen
                  ? "border-[var(--ruby-800)] bg-[var(--ruby-800)] text-[var(--parchment-100)]"
                  : "border-[var(--gold-600)] bg-[var(--parchment-200)] text-[var(--ink)]"
              }`}
            >
              {rsvpOpen ? "Open" : "Closed"}
            </button>
          </div>

          <div>
            <label htmlFor="admin-banner-input" className="block text-sm font-semibold">
              Optional Top Announcement Banner
            </label>
            <input
              id="admin-banner-input"
              type="text"
              maxLength={240}
              value={banner}
              onChange={(e) => setBanner(e.target.value)}
              placeholder="Leave blank for none (e.g. Gate 2 parking open)"
              className="mt-1.5 min-h-12 w-full rounded-md border border-[var(--gold-600)] bg-white px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Saving…" : "Save Settings"}
            </Button>
            {notice ? (
              <p role="status" className="text-sm font-medium text-[var(--ruby-800)]">
                {notice}
              </p>
            ) : null}
          </div>
        </form>
      ) : null}
    </section>
  );
}
