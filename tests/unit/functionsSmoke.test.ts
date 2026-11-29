import { describe, expect, it, vi } from "vitest";
import { createMockD1 } from "./dbApi.test";
import { onRequestGet as onGetStats } from "../../functions/api/stats";
import { onRequestGet as onGetGuest } from "../../functions/api/guest";
import { onRequestPost as onPostRsvp } from "../../functions/api/rsvp";
import type { Env } from "../../functions/_lib/db";

function makeCtx(request: Request, db: D1Database) {
  return {
    request,
    env: { DB: db },
    params: {},
    waitUntil: vi.fn(),
    passThroughOnException: vi.fn(),
    next: vi.fn(),
    data: {},
  } as unknown as Parameters<PagesFunction<Env>>[0];
}

describe("Cloudflare Pages Functions D1 smoke tests", () => {
  it("routes /api/stats, /api/guest, and /api/rsvp cleanly against D1 without external leaks", async () => {
    const { db, guests } = createMockD1();
    guests.push({
      code: "SMOKE_TOK_1",
      display_name: "Smoke Family",
      normalized_name: "smoke family",
      expected_guests: 1,
      max_party: 1,
      allowed_events: '["e1","e2","e3"]',
      active: 1,
      archived: 0,
      sent: 1,
      sent_at: "2026-11-29T12:00:00.000+05:30",
      status: "pending",
      total_guests: 0,
      responded_at: null,
      reply_source: null,
      host_notes: "",
      last_submission_id: null,
      created_at: "2026-11-29T12:00:00.000+05:30",
      updated_at: "2026-11-29T12:00:00.000+05:30",
    });

    const statsRes = await onGetStats(makeCtx(new Request("https://site.pages.dev/api/stats"), db));
    expect(statsRes.status).toBe(200);
    expect(statsRes.headers.get("Cache-Control")).toBe("public, s-maxage=20");
    expect(await statsRes.text()).not.toContain("SMOKE_TOK_1");

    const guestRes = await onGetGuest(
      makeCtx(new Request("https://site.pages.dev/api/guest?code=SMOKE_TOK_1"), db),
    );
    expect(guestRes.status).toBe(200);
    expect(guestRes.headers.get("Cache-Control")).toBe("no-store");
    expect(await guestRes.json()).toMatchObject({
      ok: true,
      guest: { displayName: "Smoke Family" },
    });

    const rsvpRes = await onPostRsvp(
      makeCtx(
        new Request("https://site.pages.dev/api/rsvp", {
          method: "POST",
          body: JSON.stringify({ inviteCode: "SMOKE_TOK_1", status: "yes", submissionId: "s-1" }),
        }),
        db,
      ),
    );
    expect(rsvpRes.status).toBe(200);
    expect(rsvpRes.headers.get("Cache-Control")).toBe("no-store");
    expect(await rsvpRes.json()).toEqual({ ok: true, rsvpId: "SMOKE_TOK_1", mode: "created" });
  });
});
