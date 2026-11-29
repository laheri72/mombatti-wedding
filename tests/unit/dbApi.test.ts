import { describe, expect, it, vi } from "vitest";
import { TOKEN_RE, formatNowIstIso, type Env } from "../../functions/_lib/db";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  readCookie,
  verifySessionToken,
} from "../../functions/_lib/adminAuth";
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

    if (q.startsWith("INSERT INTO config")) {
      config.set(String(bindings[0]), String(bindings[1]));
      return [];
    }

    if (q.startsWith("SELECT COUNT(*) AS households_yes")) {
      const yesRows = guests.filter(
        (g) => g.archived === 0 && g.active === 1 && g.status === "yes",
      );
      const guestsYes = yesRows.reduce((sum, g) => sum + g.total_guests, 0);
      return [{ households_yes: yesRows.length, guests_yes: guestsYes }];
    }

    if (q.includes("FROM guests WHERE normalized_name = ? AND code != ? AND archived = 0")) {
      return guests.filter(
        (g) =>
          g.normalized_name === String(bindings[0]) &&
          g.code !== String(bindings[1]) &&
          g.archived === 0,
      );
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

    if (q.startsWith("SELECT code, display_name") && q.includes("FROM guests ORDER BY")) {
      return [...guests];
    }

    if (q === "SELECT code, normalized_name, archived FROM guests") {
      return guests.map((g) => ({
        code: g.code,
        normalized_name: g.normalized_name,
        archived: g.archived,
      }));
    }

    if (q.startsWith("INSERT INTO guests")) {
      const [
        code,
        displayName,
        normalizedName,
        expectedGuests,
        maxParty,
        hostNotes,
        createdAt,
        updatedAt,
      ] = bindings as [
        string,
        string,
        string,
        number,
        number,
        string,
        string,
        string,
      ];
      guests.push({
        code,
        display_name: displayName,
        normalized_name: normalizedName,
        expected_guests: expectedGuests,
        max_party: maxParty,
        allowed_events: '["e1","e2","e3"]',
        active: 1,
        archived: 0,
        sent: 0,
        sent_at: null,
        status: "pending",
        total_guests: 0,
        responded_at: null,
        reply_source: null,
        host_notes: hostNotes,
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

    if (q.startsWith("UPDATE guests SET display_name = ?")) {
      const [
        displayName,
        normalizedName,
        expectedGuests,
        maxParty,
        hostNotes,
        sent,
        sentAt,
        active,
        archived,
        status,
        totalGuests,
        respondedAt,
        replySource,
        updatedAt,
        code,
      ] = bindings as [
        string,
        string,
        number,
        number,
        string,
        number,
        string | null,
        number,
        number,
        string,
        number,
        string | null,
        string | null,
        string,
        string,
      ];
      const row = guests.find((g) => g.code === code);
      if (row) {
        row.display_name = displayName;
        row.normalized_name = normalizedName;
        row.expected_guests = expectedGuests;
        row.max_party = maxParty;
        row.host_notes = hostNotes;
        row.sent = sent;
        row.sent_at = sentAt;
        row.active = active;
        row.archived = archived;
        row.status = status;
        row.total_guests = totalGuests;
        row.responded_at = respondedAt;
        row.reply_source = replySource;
        row.updated_at = updatedAt;
      }
      return [];
    }

    if (q.startsWith("INSERT INTO rsvp_history")) {
      const isHost = q.includes("'admin'");
      if (isHost) {
        const [id, guestCode, oldStatus, newStatus, totalGuests, note, createdAt] = bindings as [
          string,
          string,
          string | null,
          string,
          number,
          string,
          string,
        ];
        history.push({
          id,
          guest_code: guestCode,
          old_status: oldStatus,
          new_status: newStatus,
          total_guests: totalGuests,
          actor: "admin",
          submission_id: null,
          note,
          created_at: createdAt,
        });
      } else {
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
      }
      return [];
    }

    if (q.includes("FROM rsvp_history WHERE guest_code = ?")) {
      return history
        .filter((h) => h.guest_code === String(bindings[0]))
        .slice()
        .reverse();
    }

    if (q.startsWith("DELETE FROM rsvp_history WHERE guest_code = ?")) {
      for (let i = history.length - 1; i >= 0; i--) {
        if (history[i]!.guest_code === String(bindings[0])) history.splice(i, 1);
      }
      return [];
    }

    if (q.startsWith("DELETE FROM guests WHERE code = ?")) {
      const idx = guests.findIndex((g) => g.code === String(bindings[0]));
      if (idx !== -1) guests.splice(idx, 1);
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

describe("TOKEN_RE, formatNowIstIso & adminAuth HMAC cookies", () => {
  it("validates token formats and +05:30 IST formatting", () => {
    expect(TOKEN_RE.test("ABCD1234")).toBe(true);
    expect(TOKEN_RE.test("ali_fam-2027")).toBe(true);
    expect(TOKEN_RE.test("short7")).toBe(false);
    expect(TOKEN_RE.test("bad$token")).toBe(false);
    expect(formatNowIstIso(new Date("2026-11-29T06:30:00.000Z"))).toBe(
      "2026-11-29T12:00:00.000+05:30",
    );
  });

  it("creates and verifies signed HttpOnly admin session tokens and rejects tampered or expired ones", async () => {
    const env: Env = { ADMIN_KEY: "super-secret-pass" };
    const now = 1_700_000_000_000;
    const token = await createSessionToken(env, now);
    expect(token).toBeTruthy();

    expect(await verifySessionToken(token!, env, now + 60_000)).toBe(true);
    expect(await verifySessionToken(token!, env, now + 13 * 3600 * 1000)).toBe(false);
    expect(await verifySessionToken(`${token!}tamper`, env, now + 60_000)).toBe(false);

    const parsedCookie = readCookie(
      new Request("https://example.pages.dev/api/admin", {
        headers: { Cookie: `foo=bar; ${SESSION_COOKIE_NAME}=${encodeURIComponent(token!)}` },
      }),
      SESSION_COOKIE_NAME,
    );
    expect(parsedCookie).toBe(token);
  });
});

describe("Cloudflare D1 /api/* Pages Functions (D1-1, D1-2 & D1-3)", () => {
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

  it("supports HttpOnly cookie login, inline guest edit, host override, history, config, soft archive & safe delete", async () => {
    const { db, history } = createMockD1();
    const env: Env = { DB: db, ADMIN_KEY: "secret-family-pin" };

    const unauthGet = await onGetAdmin(
      makeContext(new Request("https://example.pages.dev/api/admin"), env),
    );
    expect(unauthGet.status).toBe(401);

    // Bad login rejected with 401
    const badLogin = await onPostAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "admin_login", passcode: "wrong" }),
        }),
        env,
      ),
    );
    expect(badLogin.status).toBe(401);

    // Valid login sets HttpOnly cookie scoped to /api/admin
    const okLogin = await onPostAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "admin_login", passcode: "secret-family-pin" }),
        }),
        env,
      ),
    );
    expect(okLogin.status).toBe(200);
    const setCookie = okLogin.headers.get("Set-Cookie") ?? "";
    expect(setCookie).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Strict");
    expect(setCookie).toContain("Path=/api/admin");
    const cookieHeader = setCookie.split(";")[0]!;

    // Bulk add using cookie auth (no X-Admin-Key needed!)
    const addRes = await onPostAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: cookieHeader },
          body: JSON.stringify({
            action: "admin_bulk_add",
            names: ["Ali Bhai & family", "  ali bhai & family ", "Hatim Bhai"],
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
    expect(addJson.added).toHaveLength(2);
    expect(addJson.skippedDuplicates).toEqual(["ali bhai & family"]);
    const aliCode = addJson.added[0]!.code;

    // Duplicate rename blocked with 409
    const dupRename = await onPostAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: cookieHeader },
          body: JSON.stringify({
            action: "admin_update",
            code: aliCode,
            displayName: "Hatim Bhai",
          }),
        }),
        env,
      ),
    );
    expect(dupRename.status).toBe(409);

    // Inline edit: expectedGuests = 4, notes, manual host status = yes
    const editRes = await onPostAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: cookieHeader },
          body: JSON.stringify({
            action: "admin_update",
            code: aliCode,
            displayName: "Ali Bhai (Surat)",
            expectedGuests: 4,
            notes: "Arriving 13 Jan morning",
            sent: true,
            status: "yes",
          }),
        }),
        env,
      ),
    );
    expect(editRes.status).toBe(200);
    const editJson = (await editRes.json()) as {
      guest: {
        displayName: string;
        expectedGuests: number;
        totalGuests: number;
        replySource: string;
        notes: string;
      };
    };
    expect(editJson.guest).toMatchObject({
      displayName: "Ali Bhai (Surat)",
      expectedGuests: 4,
      totalGuests: 4,
      replySource: "admin",
      notes: "Arriving 13 Jan morning",
    });

    const listRes = await onGetAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          headers: { Cookie: cookieHeader },
        }),
        env,
      ),
    );
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {
      summary: { total: number; sent: number; yes: number; expectedHeadcount: number; confirmedHeadcount: number };
    };
    expect(listJson.summary).toMatchObject({
      total: 2,
      sent: 1,
      yes: 1,
      expectedHeadcount: 5,
      confirmedHeadcount: 4,
    });

    // Direct guest lookup returns note ONLY for matching active token; stats never leaks notes
    const guestWithNote = await onGetGuest(
      makeContext(new Request(`https://example.pages.dev/api/guest?code=${aliCode}`), env),
    );
    expect(await guestWithNote.json()).toMatchObject({
      ok: true,
      guest: {
        displayName: "Ali Bhai (Surat)",
        note: "Arriving 13 Jan morning",
      },
    });
    const wrongGuest = await onGetGuest(
      makeContext(new Request("https://example.pages.dev/api/guest?code=OTHERTOK99"), env),
    );
    expect(await wrongGuest.json()).toEqual({ ok: true, guest: null });

    // Stats reflect 4 confirmed seats and never include guest notes
    const statsRes = await onGetStats(
      makeContext(new Request("https://example.pages.dev/api/stats"), env),
    );
    const statsText = await statsRes.text();
    expect(statsText).not.toContain("Arriving 13 Jan morning");
    const statsJson = JSON.parse(statsText) as {
      counters: { householdsYes: number; guestsYes: number };
    };
    expect(statsJson.counters).toMatchObject({ householdsYes: 1, guestsYes: 4 });

    // Guest RSVP override + history log
    const guestPost = await onPostRsvp(
      makeContext(
        new Request("https://example.pages.dev/api/rsvp", {
          method: "POST",
          body: JSON.stringify({
            inviteCode: aliCode,
            status: "no",
            submissionId: "sub-guest-1",
            website: "",
          }),
        }),
        env,
      ),
    );
    expect(guestPost.status).toBe(200);
    expect(history).toHaveLength(2);

    const histRes = await onPostAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: cookieHeader },
          body: JSON.stringify({ action: "admin_history", code: aliCode }),
        }),
        env,
      ),
    );
    const histJson = (await histRes.json()) as {
      ok: boolean;
      history: { actor: string; newStatus: string }[];
    };
    expect(histJson.history).toHaveLength(2);
    expect(histJson.history[0]).toMatchObject({ actor: "guest", newStatus: "no" });
    expect(histJson.history[1]).toMatchObject({ actor: "admin", newStatus: "yes" });

    // Config save toggles rsvpOpen + banner
    const cfgRes = await onPostAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: cookieHeader },
          body: JSON.stringify({
            action: "admin_config",
            rsvpOpen: false,
            banner: "Parking at Gate 2",
          }),
        }),
        env,
      ),
    );
    expect(cfgRes.status).toBe(200);
    expect(await cfgRes.json()).toEqual({
      ok: true,
      config: { rsvpOpen: false, banner: "Parking at Gate 2", publicCounters: true },
    });

    // Archive hides guest from public lookup
    await onPostAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: cookieHeader },
          body: JSON.stringify({ action: "admin_update", code: aliCode, archived: true }),
        }),
        env,
      ),
    );
    const hiddenGuest = await onGetGuest(
      makeContext(new Request(`https://example.pages.dev/api/guest?code=${aliCode}`), env),
    );
    expect(await hiddenGuest.json()).toEqual({ ok: true, guest: null });

    // Direct permanent delete works on archived AND non-archived accidental rows
    const deletedArchivedOk = await onPostAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: cookieHeader },
          body: JSON.stringify({ action: "admin_delete", code: aliCode }),
        }),
        env,
      ),
    );
    expect(deletedArchivedOk.status).toBe(200);

    const hatimCode = addJson.added[1]!.code;
    const directDeleteActive = await onPostAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: cookieHeader },
          body: JSON.stringify({ action: "admin_delete", code: hatimCode }),
        }),
        env,
      ),
    );
    expect(directDeleteActive.status).toBe(200);

    // Logout expires cookie
    const logoutRes = await onPostAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "admin_logout" }),
        }),
        env,
      ),
    );
    expect(logoutRes.headers.get("Set-Cookie")).toContain("Max-Age=0");
  });
});
