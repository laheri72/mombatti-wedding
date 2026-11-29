import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { EventSettingsPanel } from "../components/admin/EventSettingsPanel";
import { GuestRowCard } from "../components/admin/GuestRowCard";
import { Button } from "../components/Button";
import { JewelLoader } from "../components/JewelLoader";
import { wedding } from "../data/wedding";
import { downloadGuestsCsv } from "../lib/adminCsv";
import {
  adminBulkAddGuests,
  adminDeleteGuest,
  adminLogin,
  adminLogout,
  adminSaveConfig,
  adminUpdateGuest,
  fetchAdminGuests,
  type AdminConfig,
  type AdminGuestRecord,
  type AdminSummary,
} from "../lib/api";
import { formatIstDate, formatIstWeekday } from "../lib/time";

type FilterTab = "all" | "not-sent" | "pending" | "yes" | "no" | "archived";
type SortMode = "newest" | "replies" | "name" | "unsent";

const DEFAULT_SUMMARY: AdminSummary = {
  total: 0,
  sent: 0,
  yes: 0,
  no: 0,
  pending: 0,
  archived: 0,
  expectedHeadcount: 0,
  confirmedHeadcount: 0,
};

const DEFAULT_CONFIG: AdminConfig = {
  rsvpOpen: true,
  banner: "",
  publicCounters: true,
};

export default function Admin() {
  const [passInput, setPassInput] = useState("");
  const [checkingSession, setCheckingSession] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [guests, setGuests] = useState<readonly AdminGuestRecord[]>([]);
  const [summary, setSummary] = useState<AdminSummary>(DEFAULT_SUMMARY);
  const [config, setConfig] = useState<AdminConfig>(DEFAULT_CONFIG);

  const [bulkText, setBulkText] = useState("");
  const [adding, setAdding] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [bulkNotice, setBulkNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterTab>("all");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [search, setSearch] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [updatingCode, setUpdatingCode] = useState<string | null>(null);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://mombatti-wedding.pages.dev";

  const loadList = useCallback(async (silent401 = false) => {
    setLoading(true);
    if (!silent401) setAuthError(null);
    try {
      const data = await fetchAdminGuests();
      setGuests(data.guests);
      setSummary(data.summary);
      if (data.config) setConfig(data.config);
      setUnlocked(true);
    } catch (err) {
      setUnlocked(false);
      if (!silent401) {
        setAuthError(err instanceof Error ? err.message : "Unable to load guest list.");
      }
    } finally {
      setLoading(false);
      setCheckingSession(false);
    }
  }, []);

  useEffect(() => {
    void loadList(true);
  }, [loadList]);

  async function handleUnlock(e: FormEvent) {
    e.preventDefault();
    const candidate = passInput.trim();
    if (!candidate) return;
    setLoading(true);
    setAuthError(null);
    try {
      await adminLogin(candidate);
      setPassInput("");
      await loadList(false);
    } catch (err) {
      setLoading(false);
      setAuthError(err instanceof Error ? err.message : "Invalid admin passcode.");
    }
  }

  async function handleSignOut() {
    try {
      await adminLogout();
    } catch {
      // Clear local state regardless
    }
    setPassInput("");
    setUnlocked(false);
    setGuests([]);
    setSummary(DEFAULT_SUMMARY);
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
      const res = await adminBulkAddGuests(names);
      setBulkText("");
      const skippedMsg =
        res.skippedDuplicates.length > 0
          ? ` Skipped ${res.skippedDuplicates.length} duplicate(s): ${res.skippedDuplicates.join(", ")}.`
          : "";
      setBulkNotice(`Created ${res.added.length} personal invite link(s).${skippedMsg}`);
      await loadList(false);
    } catch (err) {
      setBulkNotice(err instanceof Error ? err.message : "Failed to add guest names.");
    } finally {
      setAdding(false);
    }
  }

  async function handleUpdateGuest(
    guest: AdminGuestRecord,
    patch: Omit<Parameters<typeof adminUpdateGuest>[0], "code">,
  ) {
    setUpdatingCode(guest.code);
    try {
      await adminUpdateGuest({ code: guest.code, ...patch });
      await loadList(false);
    } finally {
      setUpdatingCode(null);
    }
  }

  async function handleDeleteGuest(guest: AdminGuestRecord) {
    setUpdatingCode(guest.code);
    try {
      await adminDeleteGuest(guest.code);
      await loadList(false);
    } finally {
      setUpdatingCode(null);
    }
  }

  async function handleSaveConfig(patch: { rsvpOpen: boolean; banner: string }) {
    setSavingConfig(true);
    try {
      const res = await adminSaveConfig(patch);
      setConfig(res.config);
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleCopyLink(guest: AdminGuestRecord) {
    const link = `${origin}/?g=${guest.code}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedCode(guest.code);
      window.setTimeout(() => setCopiedCode(null), 2500);
    } catch {
      // Clipboard blocked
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

  const notSentCount = useMemo(
    () => guests.filter((g) => !g.archived && g.active && !g.sent).length,
    [guests],
  );

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = guests.filter((g) => {
      if (filter === "archived") {
        if (!g.archived) return false;
      } else {
        if (g.archived) return false;
      }

      if (
        q &&
        !g.displayName.toLowerCase().includes(q) &&
        !g.code.toLowerCase().includes(q) &&
        !g.notes.toLowerCase().includes(q)
      ) {
        return false;
      }

      if (filter === "not-sent") return g.active && !g.sent;
      if (filter === "pending") return g.active && g.status !== "yes" && g.status !== "no";
      if (filter === "yes") return g.status === "yes";
      if (filter === "no") return g.status === "no";
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === "name") {
        return a.displayName.localeCompare(b.displayName);
      }
      if (sortMode === "unsent") {
        if (a.sent !== b.sent) return a.sent ? 1 : -1;
        return a.displayName.localeCompare(b.displayName);
      }
      if (sortMode === "replies") {
        const ta = a.respondedAt ?? "";
        const tb = b.respondedAt ?? "";
        if (ta !== tb) return tb.localeCompare(ta);
      }
      return (b.createdAt ?? "").localeCompare(a.createdAt ?? "");
    });
  }, [guests, filter, sortMode, search]);

  return (
    <div className="min-h-viewport bg-[var(--parchment-100)] px-4 py-8 text-[var(--ink)] sm:px-8">
      <div className="mx-auto max-w-[960px]">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--gold-500)]/50 pb-4">
          <div>
            <p className="font-display text-xs font-semibold tracking-[0.2em] uppercase text-[var(--ruby-800)]">
              Host Console · Cloudflare D1
            </p>
            <h1 className="font-heading text-3xl font-semibold italic text-[var(--ruby-900)]">
              {wedding.copy.heroTitle} — Guest Manager
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/"
              className="inline-flex min-h-12 items-center rounded-md border border-[var(--gold-600)] px-4 text-sm font-semibold text-[var(--ruby-800)] hover:bg-[var(--parchment-200)]"
            >
              View Card
            </a>
            {unlocked ? (
              <>
                <Button
                  variant="secondary"
                  onClick={() => downloadGuestsCsv(guests.filter((g) => !g.archived), origin)}
                >
                  Download CSV
                </Button>
                <Button variant="secondary" onClick={() => void handleSignOut()}>
                  Sign out
                </Button>
              </>
            ) : null}
          </div>
        </header>

        {checkingSession ? (
          <div className="mt-16 flex justify-center">
            <JewelLoader label="Checking host session…" />
          </div>
        ) : !unlocked ? (
          <form
            onSubmit={handleUnlock}
            className="mx-auto mt-10 max-w-md rounded-xl border border-[var(--gold-500)] bg-[var(--parchment-card)] p-6 shadow-sm"
          >
            <h2 className="font-heading text-2xl font-semibold italic text-[var(--ruby-900)]">
              Enter Host Passcode
            </h2>
            <p className="mt-1 text-sm text-[var(--muted-ink)]">
              Manage guest links, Yes / No replies, expected headcount, and live wedding settings.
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
          <main className="mt-6 space-y-6">
            {/* Summary */}
            <section aria-label="Summary counts" className="grid grid-cols-2 gap-3 sm:grid-cols-6">
              {[
                { label: "Total Invited", value: summary.total, sub: "" },
                { label: "Sent", value: summary.sent, sub: "" },
                { label: "Yes", value: summary.yes, sub: "" },
                { label: "No", value: summary.no, sub: "" },
                { label: "Pending", value: summary.pending, sub: "" },
                {
                  label: "Confirmed Seats",
                  value: summary.confirmedHeadcount ?? summary.yes,
                  sub: `of ${summary.expectedHeadcount ?? summary.total} expected`,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border border-[var(--gold-500)]/70 bg-[var(--parchment-card)] p-3.5 text-center"
                >
                  <p className="font-display text-2xl font-semibold text-[var(--ruby-900)]">
                    {stat.value}
                  </p>
                  <p className="text-[11px] font-semibold tracking-wider uppercase text-[var(--muted-ink)]">
                    {stat.label}
                  </p>
                  {stat.sub ? (
                    <p className="mt-0.5 text-[10px] text-[var(--muted-ink)]">{stat.sub}</p>
                  ) : null}
                </div>
              ))}
            </section>

            {/* Live Event Settings */}
            <EventSettingsPanel config={config} saving={savingConfig} onSave={handleSaveConfig} />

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
                One guest or family per line (optional:{" "}
                <code className="font-mono text-xs">Name | Seats | Personal envelope note</code>).
                Send each <code className="font-mono">?g=</code> link 1-on-1 in WhatsApp.
              </p>
              <form onSubmit={handleBulkAdd} className="mt-3 space-y-3">
                <textarea
                  aria-label="Guest names, one per line"
                  rows={4}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  className="w-full rounded-md border border-[var(--gold-600)] bg-white p-3 text-base"
                  placeholder={
                    "Ali Bhai & family | 4 | Warm welcome from Ujjain!\nMustafa Bhai Rampurawala | 2\nHatim Bhai"
                  }
                />
                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" variant="primary" disabled={adding}>
                    {adding ? "Generating…" : "Generate Personal Links"}
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={loading}
                    onClick={() => void loadList(false)}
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
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="search"
                    aria-label="Filter guests by name or notes"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name or note…"
                    className="min-h-12 rounded-md border border-[var(--gold-600)] bg-white px-3.5 py-2 text-sm"
                  />
                  <select
                    aria-label="Sort guest list"
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    className="min-h-12 rounded-md border border-[var(--gold-600)] bg-white px-3 py-2 text-sm"
                  >
                    <option value="newest">Sort: Newest Added</option>
                    <option value="replies">Sort: Recent Replies</option>
                    <option value="unsent">Sort: Not Sent First</option>
                    <option value="name">Sort: Name (A–Z)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "all", label: `All (${summary.total})` },
                    { id: "not-sent", label: `Not Sent (${notSentCount})` },
                    { id: "pending", label: `Pending (${summary.pending})` },
                    { id: "yes", label: `Yes (${summary.yes})` },
                    { id: "no", label: `No (${summary.no})` },
                    { id: "archived", label: `Archived (${summary.archived ?? 0})` },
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
                    <GuestRowCard
                      key={g.code}
                      guest={g}
                      origin={origin}
                      whatsAppHref={buildWhatsAppHref(g)}
                      copied={copiedCode === g.code}
                      updating={updatingCode === g.code}
                      onCopyLink={() => void handleCopyLink(g)}
                      onUpdate={(patch) => handleUpdateGuest(g, patch)}
                      onDeletePermanent={() => handleDeleteGuest(g)}
                    />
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
