import { describe, expect, it, vi } from "vitest";
import { TOKEN_RE, formatNowIstIso, type Env } from "../../functions/_lib/db";
import { onRequestGet as onGetStats } from "../../functions/api/stats";
import { onRequestGet as onGetGuest } from "../../functions/api/guest";
import { onRequestPost as onPostRsvp } from "../../functions/api/rsvp";
import {
  onRequestGet as onGetAdmin,
  onRequestPost as onPostAdmin,
} from "../../functions/api/admin";

interface MockGuestRow {
  code: string;
  display_name: string;
  normalized_name: string;
  expected_guests: number;
  max_party: number;
  allowed_events: string;
  active: number;
  archived: number;
  sent: number;
  sent_at: string | null;
  status: string;
  total_guests: number;
  responded_at: string | null;
  reply_source: string | null;
  host_notes: string;
  last_submission_id: string | null;
  created_at: string;
  updated_at: string;
}

interface MockHistoryRow {
  id: string;
  guest_code: string;
  old_status: string | null;
  new_status: string;
  total_guests: number;
  actor: string;
  submission_id: string | null;
  note: string;
  created_at: string;
}

export function createMockD1() {
  const guests: MockGuestRow[] = [];
  const history: MockHistoryRow[] = [];
  const config = new Map<string, string>([
    ["rsvpOpen", "true"],
    ["banner", ""],
    ["publicCounters", "true"],
  ]);

  function exec(sql: string, bindings: unknown[]) {
    const q = sql.replace(/\s+/g, " ").trim();

    if (q.startsWith("SELECT key, value FROM config")) {
      return Array.from(config.entries()).map(([key, value]) => ({ key, value }));
    }

    if (q.startsWith("SELECT value FROM config WHERE key = ?")) {
      const val = config.get(String(bindings[0]));
      return val === undefined ? [] : [{ value: val }];
    }

    if (q.startsWith("SELECT COUNT(*) AS households_yes")) {
      const yesRows = guests.filter(
        (g) => g.archived === 0 && g.active === 1 && g.status === "yes",
      );
      const guestsYes = yesRows.reduce((sum, g) => sum + g.total_guests, 0);
      return [{ households_yes: yesRows.length, guests_yes: guestsYes }];
    }

    if (q.includes("FROM guests WHERE code = ? AND archived = 0 AND active = 1")) {
      return guests.filter(
        (g) => g.code === String(bindings[0]) && g.archived === 0 && g.active === 1,
      );
    }

    if (q.includes("FROM guests WHERE code = ? AND archived = 0")) {
      return guests.filter((g) => g.code === String(bindings[0]) && g.archived === 0);
    }

    if (q.includes("FROM guests WHERE code = ?")) {
      return guests.filter((g) => g.code === String(bindings[0]));
    }

    if (q.startsWith("SELECT code, display_name") && q.includes("WHERE archived = 0")) {
      return guests.filter((g) => g.archived === 0);
    }

    if (q === "SELECT code, normalized_name, archived FROM guests") {
      return guests.map((g) => ({
        code: g.code,
        normalized_name: g.normalized_name,
        archived: g.archived,
      }));
    }

    if (q.startsWith("INSERT INTO guests")) {
      const [code, displayName, normalizedName, createdAt, updatedAt] = bindings as [
        string,
        string,
        string,
        string,
        string,
      ];
      guests.push({
        code,
        display_name: displayName,
        normalized_name: normalizedName,
        expected_guests: 1,
        max_party: 1,
        allowed_events: '["e1","e2","e3"]',
        active: 1,
        archived: 0,
        sent: 0,
        sent_at: null,
        status: "pending",
        total_guests: 0,
        responded_at: null,
        reply_source: null,
        host_notes: "",
        last_submission_id: null,
        created_at: createdAt,
        updated_at: updatedAt,
      });
      return [];
    }

    if (q.startsWith("UPDATE guests SET status = ?")) {
      const [status, totalGuests, respondedAt, lastSubId, updatedAt, code] = bindings as [
        string,
        number,
        string,
        string | null,
        string,
        string,
      ];
      const row = guests.find((g) => g.code === code);
      if (row) {
        row.status = status;
        row.total_guests = totalGuests;
        row.responded_at = respondedAt;
        row.reply_source = "guest";
        row.last_submission_id = lastSubId;
        row.updated_at = updatedAt;
      }
      return [];
    }

    if (q.startsWith("INSERT INTO rsvp_history")) {
      const [id, guestCode, oldStatus, newStatus, totalGuests, subId, createdAt] = bindings as [
        string,
        string,
        string | null,
        string,
        number,
        string | null,
        string,
      ];
      history.push({
        id,
        guest_code: guestCode,
        old_status: oldStatus,
        new_status: newStatus,
        total_guests: totalGuests,
        actor: "guest",
        submission_id: subId,
        note: "",
        created_at: createdAt,
      });
      return [];
    }

    if (q.startsWith("UPDATE guests SET sent = ?")) {
      const [sent, sentAt, active, updatedAt, code] = bindings as [
        number,
        string | null,
        number,
        string,
        string,
      ];
      const row = guests.find((g) => g.code === code);
      if (row) {
        row.sent = sent;
        row.sent_at = sentAt;
        row.active = active;
        row.updated_at = updatedAt;
      }
      return [];
    }

    throw new Error(`Unexpected SQL in mock D1: ${q}`);
  }

  function makePrepared(sql: string, bindings: unknown[] = []) {
    return {
      bind(...args: unknown[]) {
        return makePrepared(sql, args);
      },
      async first<T>() {
        const rows = exec(sql, bindings);
        return (rows[0] as T | undefined) ?? null;
      },
      async all<T>() {
        const results = exec(sql, bindings) as T[];
        return { results, success: true, meta: {} };
      },
      async run() {
        exec(sql, bindings);
        return { success: true, meta: {} };
      },
    };
  }

  const db = {
    prepare(sql: string) {
      return makePrepared(sql);
    },
    async batch(stmts: ReturnType<typeof makePrepared>[]) {
      const out = [];
      for (const s of stmts) {
        out.push(await s.run());
      }
      return out;
    },
  } as unknown as D1Database;

  return { db, guests, history, config };
}

function makeContext(request: Request, env: Env) {
  return {
    request,
    env,
    params: {},
    waitUntil: vi.fn(),
    passThroughOnException: vi.fn(),
    next: vi.fn(),
    data: {},
  } as unknown as Parameters<PagesFunction<Env>>[0];
}

describe("TOKEN_RE & formatNowIstIso", () => {
  it("accepts 8-64 char alphanumeric, underscore, and hyphen tokens", () => {
    expect(TOKEN_RE.test("ABCD1234")).toBe(true);
    expect(TOKEN_RE.test("ali_fam-2027")).toBe(true);
    expect(TOKEN_RE.test("short7")).toBe(false);
    expect(TOKEN_RE.test("bad$token")).toBe(false);
  });

  it("formats timestamps with explicit +05:30 IST offset", () => {
    const iso = formatNowIstIso(new Date("2026-11-29T06:30:00.000Z"));
    expect(iso).toBe("2026-11-29T12:00:00.000+05:30");
  });
});

describe("Cloudflare D1 /api/* Pages Functions", () => {
  it("returns 503 when DB binding is missing", async () => {
    const res = await onGetStats(
      makeContext(new Request("https://example.pages.dev/api/stats"), {}),
    );
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      ok: false,
      error: "RSVP database is not configured.",
    });
  });

  it("/api/admin auth, bulk add (with duplicate check), guest lookup, 1-tap RSVP, deduplication, and disable", async () => {
    const { db, history, config } = createMockD1();

    const noKeyRes = await onGetAdmin(
      makeContext(new Request("https://example.pages.dev/api/admin"), { DB: db }),
    );
    expect(noKeyRes.status).toBe(503);

    const env: Env = { DB: db, ADMIN_KEY: "secret-family-pin" };

    const badKeyRes = await onGetAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          headers: { "X-Admin-Key": "wrong-pin" },
        }),
        env,
      ),
    );
    expect(badKeyRes.status).toBe(401);

    const addRes = await onPostAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Admin-Key": "secret-family-pin" },
          body: JSON.stringify({
            action: "admin_bulk_add",
            names: ["Ali Bhai & family", "  ali bhai  & family ", "Hatim Bhai"],
          }),
        }),
        env,
      ),
    );
    expect(addRes.status).toBe(200);
    const addJson = (await addRes.json()) as {
      ok: boolean;
      added: { code: string; displayName: string }[];
      skippedDuplicates: string[];
    };
    expect(addJson.ok).toBe(true);
    expect(addJson.added).toHaveLength(2);
    expect(addJson.skippedDuplicates).toEqual(["ali bhai & family"]);
    const aliCode = addJson.added[0]!.code;
    expect(TOKEN_RE.test(aliCode)).toBe(true);

    // Guest lookup
    const guestRes = await onGetGuest(
      makeContext(new Request(`https://example.pages.dev/api/guest?code=${aliCode}`), env),
    );
    expect(guestRes.status).toBe(200);
    expect(guestRes.headers.get("Cache-Control")).toBe("no-store");
    expect(await guestRes.json()).toEqual({
      ok: true,
      guest: {
        displayName: "Ali Bhai & family",
        maxParty: 1,
        allowedEvents: ["e1", "e2", "e3"],
        currentStatus: null,
      },
    });

    // Bad guest token short-circuits safely
    const badGuestRes = await onGetGuest(
      makeContext(new Request("https://example.pages.dev/api/guest?code=bad!"), env),
    );
    expect(await badGuestRes.json()).toEqual({ ok: true, guest: null });

    // Submit Yes RSVP + audit log
    const yesRes = await onPostRsvp(
      makeContext(
        new Request("https://example.pages.dev/api/rsvp", {
          method: "POST",
          body: JSON.stringify({
            inviteCode: aliCode,
            status: "yes",
            submissionId: "sub-1",
            website: "",
          }),
        }),
        env,
      ),
    );
    expect(yesRes.status).toBe(200);
    expect(await yesRes.json()).toEqual({ ok: true, rsvpId: aliCode, mode: "created" });
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ guest_code: aliCode, old_status: "pending", new_status: "yes" });

    // Retry same submissionId deduplicates cleanly
    const dedupeRes = await onPostRsvp(
      makeContext(
        new Request("https://example.pages.dev/api/rsvp", {
          method: "POST",
          body: JSON.stringify({
            inviteCode: aliCode,
            status: "yes",
            submissionId: "sub-1",
            website: "",
          }),
        }),
        env,
      ),
    );
    expect(await dedupeRes.json()).toEqual({
      ok: true,
      rsvpId: aliCode,
      mode: "updated",
      deduplicated: true,
    });
    expect(history).toHaveLength(1);

    // Public stats reflect 1 confirmed household / guest without exposing names
    const statsRes = await onGetStats(
      makeContext(new Request("https://example.pages.dev/api/stats"), env),
    );
    expect(statsRes.status).toBe(200);
    expect(statsRes.headers.get("Cache-Control")).toBe("public, s-maxage=20");
    const statsText = await statsRes.text();
    expect(statsText).not.toContain("Ali Bhai");
    expect(statsText).not.toContain(aliCode);
    const statsJson = JSON.parse(statsText) as {
      counters: { householdsYes: number; guestsYes: number };
    };
    expect(statsJson.counters).toMatchObject({ householdsYes: 1, guestsYes: 1 });

    // Update RSVP to No
    const noRes = await onPostRsvp(
      makeContext(
        new Request("https://example.pages.dev/api/rsvp", {
          method: "POST",
          body: JSON.stringify({
            inviteCode: aliCode,
            status: "no",
            submissionId: "sub-2",
            website: "",
          }),
        }),
        env,
      ),
    );
    expect(await noRes.json()).toEqual({ ok: true, rsvpId: aliCode, mode: "updated" });
    expect(history).toHaveLength(2);

    // Closing RSVP prevents writes
    config.set("rsvpOpen", "false");
    const closedRes = await onPostRsvp(
      makeContext(
        new Request("https://example.pages.dev/api/rsvp", {
          method: "POST",
          body: JSON.stringify({
            inviteCode: aliCode,
            status: "yes",
            submissionId: "sub-3",
            website: "",
          }),
        }),
        env,
      ),
    );
    expect(closedRes.status).toBe(403);
    config.set("rsvpOpen", "true");

    // Admin toggles sent & disables guest
    const toggleRes = await onPostAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Admin-Key": "secret-family-pin" },
          body: JSON.stringify({ action: "admin_update", code: aliCode, sent: true, active: false }),
        }),
        env,
      ),
    );
    expect(toggleRes.status).toBe(200);
    expect(await toggleRes.json()).toEqual({
      ok: true,
      code: aliCode,
      sent: true,
      active: false,
    });

    // Disabled guest cannot view personal RSVP or submit
    const disabledGuest = await onGetGuest(
      makeContext(new Request(`https://example.pages.dev/api/guest?code=${aliCode}`), env),
    );
    expect(await disabledGuest.json()).toEqual({ ok: true, guest: null });

    const listRes = await onGetAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          headers: { "X-Admin-Key": "secret-family-pin" },
        }),
        env,
      ),
    );
    const listJson = (await listRes.json()) as {
      ok: boolean;
      summary: { total: number; sent: number; yes: number; no: number; pending: number };
    };
    expect(listJson.summary).toEqual({ total: 2, sent: 1, yes: 0, no: 1, pending: 1 });
  });
});
