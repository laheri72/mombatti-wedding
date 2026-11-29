import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Button } from "../components/Button";
import { wedding } from "../data/wedding";
import {
  adminBulkAddGuests,
  adminUpdateGuest,
  fetchAdminGuests,
  type AdminGuestRecord,
  type AdminSummary,
} from "../lib/api";
import { formatIstDate, formatIstWeekday } from "../lib/time";

type FilterTab = "all" | "not-sent" | "pending" | "yes" | "no";

const SESSION_KEY = "mwf_admin_key";

function readStoredAdminKey(): string {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) ?? "";
  } catch {
    return "";
  }
}

export default function Admin() {
  const [adminKey, setAdminKey] = useState<string>(() =>
    typeof window !== "undefined" ? readStoredAdminKey() : "",
  );
  const [passInput, setPassInput] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [guests, setGuests] = useState<readonly AdminGuestRecord[]>([]);
  const [summary, setSummary] = useState<AdminSummary>({
    total: 0,
    sent: 0,
    yes: 0,
    no: 0,
    pending: 0,
  });

  const [bulkText, setBulkText] = useState("");
  const [adding, setAdding] = useState(false);
  const [bulkNotice, setBulkNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [updatingCode, setUpdatingCode] = useState<string | null>(null);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://mombatti-wedding.pages.dev";

  const loadList = useCallback(async (key: string) => {
    setLoading(true);
    setAuthError(null);
    try {
      const data = await fetchAdminGuests(key);
      setGuests(data.guests);
      setSummary(data.summary);
      setUnlocked(true);
      try {
        window.sessionStorage.setItem(SESSION_KEY, key);
      } catch {
        // Ignore blocked storage
      }
    } catch (err) {
      setUnlocked(false);
      setAuthError(err instanceof Error ? err.message : "Unable to load guest list.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (adminKey) {
      void loadList(adminKey);
    }
  }, [adminKey, loadList]);

  async function handleUnlock(e: FormEvent) {
    e.preventDefault();
    const candidate = passInput.trim();
    if (!candidate) return;
    setAdminKey(candidate);
    await loadList(candidate);
  }

  function handleSignOut() {
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
    setAdminKey("");
    setPassInput("");
    setUnlocked(false);
    setGuests([]);
  }

  async function handleBulkAdd(e: FormEvent) {
    e.preventDefault();
    const names = bulkText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length >= 2);
    if (names.length === 0) {
      setBulkNotice("Paste at least one guest or family name (minimum 2 characters).");
      return;
    }

    setAdding(true);
    setBulkNotice(null);
    try {
      const res = await adminBulkAddGuests(adminKey, names);
      setBulkText("");
      const skippedMsg =
        res.skippedDuplicates.length > 0
          ? ` Skipped ${res.skippedDuplicates.length} duplicate(s): ${res.skippedDuplicates.join(", ")}.`
          : "";
      setBulkNotice(`Created ${res.added.length} personal invite link(s).${skippedMsg}`);
      await loadList(adminKey);
    } catch (err) {
      setBulkNotice(err instanceof Error ? err.message : "Failed to add guest names.");
    } finally {
      setAdding(false);
    }
  }

  async function handleToggle(
    guest: AdminGuestRecord,
    patch: { sent?: boolean; active?: boolean },
  ) {
    setUpdatingCode(guest.code);
    try {
      const res = await adminUpdateGuest(adminKey, { code: guest.code, ...patch });
      setGuests((prev) =>
        prev.map((g) =>
          g.code === guest.code ? { ...g, sent: res.sent, active: res.active } : g,
        ),
      );
      if (typeof patch.sent === "boolean") {
        setSummary((s) => ({
          ...s,
          sent: s.sent + (res.sent && !guest.sent ? 1 : !res.sent && guest.sent ? -1 : 0),
        }));
      }
    } finally {
      setUpdatingCode(null);
    }
  }

  async function handleCopyLink(guest: AdminGuestRecord) {
    const link = `${origin}/?g=${guest.code}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedCode(guest.code);
      window.setTimeout(() => setCopiedCode(null), 2500);
    } catch {
      // Clipboard blocked; URL still shown cleanly
    }
  }

  function buildWhatsAppHref(guest: AdminGuestRecord): string {
    const link = `${origin}/?g=${guest.code}`;
    const msg = [
      `Assalamo Alaikum ${guest.displayName},`,
      "",
      `You are warmly invited to the wedding of ${wedding.copy.heroTitle} on ${formatIstWeekday(
        wedding.mainDateIso,
      )}, ${formatIstDate(wedding.mainDateIso)} at ${wedding.venue.name}, ${wedding.venue.city}.`,
      "",
      "Please tap your personal link below to open the card and reply Yes or No:",
      link,
    ].join("\n");
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (q && !g.displayName.toLowerCase().includes(q) && !g.code.toLowerCase().includes(q)) {
        return false;
      }
      if (filter === "not-sent") return g.active && !g.sent;
      if (filter === "pending") return g.active && g.status !== "yes" && g.status !== "no";
      if (filter === "yes") return g.status === "yes";
      if (filter === "no") return g.status === "no";
      return true;
    });
  }, [guests, filter, search]);

  return (
    <div className="min-h-viewport bg-[var(--parchment-100)] px-4 py-8 text-[var(--ink)] sm:px-8">
      <div className="mx-auto max-w-[920px]">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--gold-500)]/50 pb-4">
          <div>
            <p className="font-display text-xs font-semibold tracking-[0.2em] uppercase text-[var(--ruby-800)]">
              Host Console · Private
            </p>
            <h1 className="font-heading text-3xl font-semibold italic text-[var(--ruby-900)]">
              {wedding.copy.heroTitle} — Guest Links
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/"
              className="inline-flex min-h-12 items-center rounded-md border border-[var(--gold-600)] px-4 text-sm font-semibold text-[var(--ruby-800)] hover:bg-[var(--parchment-200)]"
            >
              View Card
            </a>
            {unlocked ? (
              <Button variant="secondary" onClick={handleSignOut}>
                Sign out
              </Button>
            ) : null}
          </div>
        </header>

        {!unlocked ? (
          <form
            onSubmit={handleUnlock}
            className="mx-auto mt-10 max-w-md rounded-xl border border-[var(--gold-500)] bg-[var(--parchment-card)] p-6 shadow-sm"
          >
            <h2 className="font-heading text-2xl font-semibold italic text-[var(--ruby-900)]">
              Enter Host Passcode
            </h2>
            <p className="mt-1 text-sm text-[var(--muted-ink)]">
              Generate personal <code className="font-mono">?g=</code> invitation links and track
              Yes / No replies.
            </p>
            <label htmlFor="admin-key" className="mt-4 block text-sm font-semibold">
              Passcode
            </label>
            <input
              id="admin-key"
              type="password"
              required
              autoComplete="current-password"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              className="mt-1.5 min-h-12 w-full rounded-md border border-[var(--gold-600)] bg-white px-3.5 py-2 text-base"
              placeholder="Host admin passcode"
            />
            {authError ? (
              <p role="alert" className="mt-3 text-sm font-medium text-[var(--ruby-800)]">
                {authError}
              </p>
            ) : null}
            <Button type="submit" variant="primary" disabled={loading} className="mt-5 w-full">
              {loading ? "Checking…" : "Unlock Guest Manager"}
            </Button>
          </form>
        ) : (
          <main className="mt-6 space-y-8">
            {/* Summary */}
            <section aria-label="Summary counts" className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                { label: "Total Invited", value: summary.total },
                { label: "Sent", value: summary.sent },
                { label: "Yes", value: summary.yes },
                { label: "No", value: summary.no },
                { label: "Pending", value: summary.pending },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border border-[var(--gold-500)]/70 bg-[var(--parchment-card)] p-3.5 text-center"
                >
                  <p className="font-display text-2xl font-semibold text-[var(--ruby-900)]">
                    {stat.value}
                  </p>
                  <p className="text-xs font-semibold tracking-wider uppercase text-[var(--muted-ink)]">
                    {stat.label}
                  </p>
                </div>
              ))}
            </section>

            {/* Bulk Add */}
            <section
              aria-labelledby="bulk-add-heading"
              className="rounded-xl border border-[var(--gold-500)]/70 bg-[var(--parchment-card)] p-5"
            >
              <h2
                id="bulk-add-heading"
                className="font-heading text-2xl font-semibold italic text-[var(--ruby-900)]"
              >
                Paste Guest Names
              </h2>
              <p className="mt-1 text-sm text-[var(--muted-ink)]">
                One guest or family per line. Each line gets its own personal{" "}
                <code className="font-mono">?g=</code> link. Send each link 1-on-1 in WhatsApp (do
                not paste a personal link into a group).
              </p>
              <form onSubmit={handleBulkAdd} className="mt-3 space-y-3">
                <textarea
                  aria-label="Guest names, one per line"
                  rows={5}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  className="w-full rounded-md border border-[var(--gold-600)] bg-white p-3 text-base"
                  placeholder={"Ali Bhai & family\nMustafa Bhai Rampurawala\nHatim Bhai"}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" variant="primary" disabled={adding}>
                    {adding ? "Generating…" : "Generate Personal Links"}
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={loading}
                    onClick={() => void loadList(adminKey)}
                  >
                    {loading ? "Refreshing…" : "Refresh List"}
                  </Button>
                </div>
                {bulkNotice ? (
                  <p role="status" className="text-sm font-medium text-[var(--ruby-800)]">
                    {bulkNotice}
                  </p>
                ) : null}
              </form>
            </section>

            {/* Guest List */}
            <section aria-labelledby="guest-list-heading" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2
                  id="guest-list-heading"
                  className="font-heading text-2xl font-semibold italic text-[var(--ruby-900)]"
                >
                  Guest List ({filteredGuests.length})
                </h2>
                <input
                  type="search"
                  aria-label="Filter guests by name"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name…"
                  className="min-h-12 rounded-md border border-[var(--gold-600)] bg-white px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "not-sent", label: "Not Sent" },
                    { id: "pending", label: "Pending Reply" },
                    { id: "yes", label: "Yes" },
                    { id: "no", label: "No" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`min-h-10 cursor-pointer rounded-full border px-3.5 text-xs font-semibold tracking-wider uppercase ${
                      filter === tab.id
                        ? "border-[var(--ruby-800)] bg-[var(--ruby-800)] text-[var(--parchment-100)]"
                        : "border-[var(--gold-500)] bg-[var(--parchment-200)] text-[var(--ink)]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filteredGuests.length === 0 ? (
                <p className="rounded-lg border border-[var(--gold-300)] bg-[var(--parchment-200)] p-6 text-center text-sm text-[var(--muted-ink)]">
                  No guests match this filter yet.
                </p>
              ) : (
                <ul className="space-y-3">
                  {filteredGuests.map((g) => (
                    <li
                      key={g.code}
                      className={`rounded-lg border p-4 ${
                        g.active
                          ? "border-[var(--gold-500)] bg-[var(--parchment-card)]"
                          : "border-[var(--gold-300)] bg-[var(--parchment-200)] opacity-70"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-heading text-xl font-semibold italic text-[var(--ruby-900)]">
                            {g.displayName}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-[var(--muted-ink)]">
                            /?g={g.code}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase">
                          <span
                            className={`rounded-full px-2.5 py-1 ${
                              g.status === "yes"
                                ? "bg-[var(--ruby-800)] text-[var(--parchment-100)]"
                                : g.status === "no"
                                  ? "bg-[var(--parchment-300)] text-[var(--ink)]"
                                  : "border border-[var(--gold-500)] text-[var(--ruby-800)]"
                            }`}
                          >
                            {g.status === "yes"
                              ? "Yes"
                              : g.status === "no"
                                ? "No"
                                : "Pending"}
                          </span>
                          <span className="rounded-full border border-[var(--gold-500)] px-2.5 py-1 text-[var(--muted-ink)]">
                            {g.sent ? "Sent" : "Not Sent"}
                          </span>
                          {!g.active ? (
                            <span className="rounded-full bg-[var(--ruby-950)] px-2.5 py-1 text-[var(--gold-100)]">
                              Disabled
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <a
                          href={buildWhatsAppHref(g)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            if (!g.sent) void handleToggle(g, { sent: true });
                          }}
                          className="inline-flex min-h-12 items-center rounded-md border border-[var(--gold-500)] bg-[var(--ruby-800)] px-4 text-xs font-semibold tracking-wide text-[var(--parchment-100)] hover:bg-[var(--ruby-900)]"
                        >
                          Send on WhatsApp
                        </a>
                        <Button
                          variant="secondary"
                          onClick={() => void handleCopyLink(g)}
                          className="px-4 text-xs"
                        >
                          {copiedCode === g.code ? "Copied!" : "Copy Link"}
                        </Button>
                        <Button
                          variant="secondary"
                          disabled={updatingCode === g.code}
                          onClick={() => void handleToggle(g, { sent: !g.sent })}
                          className="px-3 text-xs"
                        >
                          {g.sent ? "Mark Unsent" : "Mark Sent"}
                        </Button>
                        <Button
                          variant="secondary"
                          disabled={updatingCode === g.code}
                          onClick={() => void handleToggle(g, { active: !g.active })}
                          className="px-3 text-xs"
                        >
                          {g.active ? "Disable" : "Enable"}
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </main>
        )}
      </div>
    </div>
  );
}
