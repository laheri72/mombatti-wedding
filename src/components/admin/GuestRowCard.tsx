import { useEffect, useState, type FormEvent } from "react";
import { Button } from "../Button";
import { formatIstTimestamp } from "../../lib/adminCsv";
import { fetchAdminHistory, type AdminGuestRecord, type AdminHistoryEntry } from "../../lib/api";

interface GuestRowCardProps {
  guest: AdminGuestRecord;
  origin: string;
  whatsAppHref: string;
  copied: boolean;
  updating: boolean;
  onCopyLink: () => void;
  onUpdate: (patch: {
    displayName?: string;
    expectedGuests?: number;
    notes?: string;
    sent?: boolean;
    active?: boolean;
    archived?: boolean;
    status?: "yes" | "no" | "pending";
  }) => Promise<void>;
  onDeletePermanent: () => Promise<void>;
}

export function GuestRowCard({
  guest,
  whatsAppHref,
  copied,
  updating,
  onCopyLink,
  onUpdate,
  onDeletePermanent,
}: GuestRowCardProps) {
  const [manageOpen, setManageOpen] = useState(false);
  const [nameInput, setNameInput] = useState(guest.displayName);
  const [seatsInput, setSeatsInput] = useState(String(guest.expectedGuests));
  const [notesInput, setNotesInput] = useState(guest.notes);
  const [editError, setEditError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [history, setHistory] = useState<readonly AdminHistoryEntry[] | null>(null);

  useEffect(() => {
    setNameInput(guest.displayName);
    setSeatsInput(String(guest.expectedGuests));
    setNotesInput(guest.notes);
  }, [guest.displayName, guest.expectedGuests, guest.notes]);

  function flashSaved(msg: string) {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 2500);
  }

  async function handleSaveDetails(e: FormEvent) {
    e.preventDefault();
    setEditError(null);
    setSavedNotice(null);
    const parsedSeats = Number(seatsInput);
    if (!Number.isInteger(parsedSeats) || parsedSeats < 1 || parsedSeats > 50) {
      setEditError("Expected seats must be between 1 and 50.");
      return;
    }
    try {
      await onUpdate({
        displayName: nameInput.trim(),
        expectedGuests: parsedSeats,
        notes: notesInput.trim(),
      });
      flashSaved("Saved details.");
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Could not save changes.");
    }
  }

  async function handleOverride(status: "yes" | "no" | "pending") {
    setEditError(null);
    try {
      await onUpdate({ status });
      flashSaved(`Updated status to ${status}.`);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Could not update reply.");
    }
  }

  async function handleToggleHistory() {
    if (historyOpen) {
      setHistoryOpen(false);
      return;
    }
    setHistoryOpen(true);
    setHistoryLoading(true);
    try {
      const res = await fetchAdminHistory(guest.code);
      setHistory(res.history);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }

  const respondedLabel = formatIstTimestamp(guest.respondedAt);
  const sentLabel = guest.sent ? formatIstTimestamp(guest.sentAt) : "";

  return (
    <li
      className={`rounded-lg border p-4 ${
        guest.archived
          ? "border-[var(--gold-300)] bg-[var(--parchment-200)]/70 opacity-80"
          : guest.active
            ? "border-[var(--gold-500)] bg-[var(--parchment-card)]"
            : "border-[var(--gold-300)] bg-[var(--parchment-200)] opacity-75"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-heading text-xl font-semibold italic text-[var(--ruby-900)]">
            {guest.displayName}
            {guest.expectedGuests > 1 ? (
              <span className="ml-2 font-sans text-xs font-semibold not-italic text-[var(--muted-ink)]">
                (×{guest.expectedGuests} expected)
              </span>
            ) : null}
          </p>
          <p className="mt-0.5 font-mono text-xs text-[var(--muted-ink)]">/?g={guest.code}</p>
          {guest.notes ? (
            <p className="mt-1 text-xs text-[var(--ruby-800)]">
              <strong>Envelope note:</strong> {guest.notes}
            </p>
          ) : null}
          {sentLabel ? (
            <p className="mt-0.5 text-xs text-[var(--muted-ink)]">Sent {sentLabel} IST</p>
          ) : null}
          {respondedLabel ? (
            <p className="mt-0.5 text-xs text-[var(--muted-ink)]">
              Replied {respondedLabel} IST
              {guest.replySource === "admin" ? " · updated by host" : ""}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase">
          <span
            className={`rounded-full px-2.5 py-1 ${
              guest.status === "yes"
                ? "bg-[var(--ruby-800)] text-[var(--parchment-100)]"
                : guest.status === "no"
                  ? "bg-[var(--parchment-300)] text-[var(--ink)]"
                  : "border border-[var(--gold-500)] text-[var(--ruby-800)]"
            }`}
          >
            {guest.status === "yes"
              ? `Yes${guest.totalGuests > 1 ? ` · ${guest.totalGuests}` : ""}`
              : guest.status === "no"
                ? "No"
                : "Pending"}
          </span>
          <span className="rounded-full border border-[var(--gold-500)] px-2.5 py-1 text-[var(--muted-ink)]">
            {guest.sent ? "Sent" : "Not Sent"}
          </span>
          {!guest.active && !guest.archived ? (
            <span className="rounded-full bg-[var(--ruby-950)] px-2.5 py-1 text-[var(--gold-100)]">
              Disabled
            </span>
          ) : null}
          {guest.archived ? (
            <span className="rounded-full bg-[var(--ink)] px-2.5 py-1 text-[var(--parchment-100)]">
              Archived
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {!guest.archived ? (
          <>
            <a
              href={whatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                if (!guest.sent) void onUpdate({ sent: true });
              }}
              className="inline-flex min-h-12 items-center rounded-md border border-[var(--gold-500)] bg-[var(--ruby-800)] px-4 text-xs font-semibold tracking-wide text-[var(--parchment-100)] hover:bg-[var(--ruby-900)]"
            >
              Send on WhatsApp
            </a>
            <Button variant="secondary" onClick={onCopyLink} className="px-4 text-xs">
              {copied ? "Copied!" : "Copy Link"}
            </Button>
            <Button
              variant="secondary"
              disabled={updating}
              onClick={() => void onUpdate({ sent: !guest.sent })}
              className="px-3 text-xs"
            >
              {guest.sent ? "Mark Unsent" : "Mark Sent"}
            </Button>
          </>
        ) : null}
        <Button
          variant="secondary"
          onClick={() => {
            setConfirmDelete(false);
            setManageOpen((v) => !v);
          }}
          className="px-3 text-xs"
        >
          {manageOpen ? "Close Manage" : "Manage"}
        </Button>
      </div>

      {manageOpen ? (
        <div className="mt-4 space-y-4 border-t border-[var(--gold-300)] pt-4">
          <form onSubmit={handleSaveDetails} className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted-ink)]">
                Guest / Family Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-md border border-[var(--gold-600)] bg-white px-3 py-1.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted-ink)]">
                Expected Seats
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={seatsInput}
                onChange={(e) => setSeatsInput(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-md border border-[var(--gold-600)] bg-white px-3 py-1.5 text-sm"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted-ink)]">
                Personal Envelope Note{" "}
                <span className="font-normal normal-case text-[var(--muted-ink)]">
                  (shown only to this guest on their envelope)
                </span>
              </label>
              <textarea
                rows={2}
                maxLength={500}
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Optional warm message for this family, e.g. Looking forward to welcoming you from Surat!"
                className="mt-1 w-full rounded-md border border-[var(--gold-600)] bg-white px-3 py-2 text-sm"
              />
            </div>

            {editError ? (
              <p role="alert" className="text-xs font-medium text-[var(--ruby-800)] sm:col-span-3">
                {editError}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
              <Button type="submit" variant="primary" disabled={updating} className="px-4 text-xs">
                {updating ? "Saving…" : "Save Details"}
              </Button>
              {savedNotice ? (
                <p role="status" className="text-xs font-semibold text-[var(--ruby-800)]">
                  {savedNotice}
                </p>
              ) : null}
            </div>
          </form>

          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--gold-300)]/70 pt-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-ink)]">
              Host Override:
            </span>
            {(
              [
                { value: "yes", label: "Mark Yes" },
                { value: "no", label: "Mark No" },
                { value: "pending", label: "Reset Pending" },
              ] as const
            ).map((opt) => (
              <Button
                key={opt.value}
                variant="secondary"
                disabled={updating}
                onClick={() => void handleOverride(opt.value)}
                className="min-h-10 px-3 text-xs"
              >
                {opt.label}
              </Button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--gold-300)]/70 pt-3">
            {!guest.archived ? (
              <Button
                variant="secondary"
                disabled={updating}
                onClick={() => void onUpdate({ active: !guest.active })}
                className="min-h-10 px-3 text-xs"
              >
                {guest.active ? "Disable Link" : "Enable Link"}
              </Button>
            ) : null}

            <Button
              variant="secondary"
              disabled={updating}
              onClick={() => {
                setConfirmDelete(false);
                void onUpdate({ archived: !guest.archived });
              }}
              className="min-h-10 px-3 text-xs"
            >
              {guest.archived ? "Restore Guest" : "Archive"}
            </Button>

            {confirmDelete ? (
              <>
                <Button
                  variant="primary"
                  disabled={updating}
                  onClick={() => void onDeletePermanent()}
                  className="min-h-10 px-3 text-xs"
                >
                  Confirm Delete
                </Button>
                <Button
                  variant="secondary"
                  disabled={updating}
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-10 px-3 text-xs"
                >
                  Cancel
                </Button>
              </>
            ) : (
              <Button
                variant="secondary"
                disabled={updating}
                onClick={() => setConfirmDelete(true)}
                className="min-h-10 px-3 text-xs"
              >
                Delete Guest
              </Button>
            )}

            <Button
              variant="secondary"
              onClick={() => void handleToggleHistory()}
              className="min-h-10 px-3 text-xs"
            >
              {historyOpen ? "Hide History" : "Reply History"}
            </Button>
          </div>

          {historyOpen ? (
            <div className="rounded-md border border-[var(--gold-300)] bg-white p-3 text-xs">
              {historyLoading ? (
                <p className="text-[var(--muted-ink)]">Loading history…</p>
              ) : !history || history.length === 0 ? (
                <p className="text-[var(--muted-ink)]">No RSVP replies recorded yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {history.map((item) => (
                    <li key={item.id} className="flex flex-wrap justify-between gap-2">
                      <span>
                        <strong className="capitalize text-[var(--ruby-900)]">{item.actor}</strong>{" "}
                        changed {item.oldStatus ?? "pending"} →{" "}
                        <strong className="uppercase">{item.newStatus}</strong>
                        {item.note ? ` (${item.note})` : ""}
                      </span>
                      <span className="text-[var(--muted-ink)]">
                        {formatIstTimestamp(item.createdAt)} IST
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
