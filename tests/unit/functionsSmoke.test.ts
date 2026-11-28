import { describe, expect, it, vi } from "vitest";
import { onRequestGet as onGetStats } from "../../functions/api/stats";
import { onRequestGet as onGetGuest } from "../../functions/api/guest";
import { onRequestPost as onPostRsvp } from "../../functions/api/rsvp";

function makeCtx(request: Request, gasUrl = "https://script.google.com/macros/s/smoke/exec") {
  return {
    request,
    env: { GAS_WEBAPP_URL: gasUrl },
    params: {},
    waitUntil: vi.fn(),
    passThroughOnException: vi.fn(),
    next: vi.fn(),
    data: {},
  } as unknown as Parameters<PagesFunction<{ GAS_WEBAPP_URL?: string }>>[0];
}

describe("Cloudflare Pages Functions smoke tests", () => {
  it("routes /api/stats, /api/guest, and /api/rsvp cleanly without leaking GAS_WEBAPP_URL", async () => {
    const secretUrl = "https://script.google.com/macros/s/SECRET_DEPLOY_ID/exec";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async (input: string) => {
        if (input.includes("action=stats")) {
          return new Response(
            JSON.stringify({
              ok: true,
              serverNow: "2026-11-28T15:00:00.000Z",
              config: { banner: "", rsvpOpen: true, publicCounters: true, wishesWallEnabled: true },
              counters: { householdsYes: 0, guestsYes: 0, events: { e1: 0, e2: 0, e3: 0 } },
              wall: [],
            }),
            { status: 200 },
          );
        }
        if (input.includes("action=guest")) {
          return new Response(
            JSON.stringify({ ok: true, guest: null }),
            { status: 200 },
          );
        }
        return new Response(
          JSON.stringify({ ok: true, rsvpId: "smoke-id", mode: "created" }),
          { status: 200 },
        );
      }),
    );

    const statsRes = await onGetStats(makeCtx(new Request("https://site.pages.dev/api/stats"), secretUrl));
    expect(statsRes.status).toBe(200);
    expect(statsRes.headers.get("Cache-Control")).toBe("public, s-maxage=20");
    expect(await statsRes.text()).not.toContain("SECRET_DEPLOY_ID");

    const guestRes = await onGetGuest(makeCtx(new Request("https://site.pages.dev/api/guest?code=VALID_CODE_1"), secretUrl));
    expect(guestRes.status).toBe(200);
    expect(guestRes.headers.get("Cache-Control")).toBe("no-store");

    const rsvpRes = await onPostRsvp(
      makeCtx(
        new Request("https://site.pages.dev/api/rsvp", {
          method: "POST",
          body: JSON.stringify({ name: "Smoke Test", phone: "+919876543210" }),
        }),
        secretUrl,
      ),
    );
    expect(rsvpRes.status).toBe(200);
    expect(rsvpRes.headers.get("Cache-Control")).toBe("no-store");
    expect(await rsvpRes.text()).not.toContain("SECRET_DEPLOY_ID");

    vi.unstubAllGlobals();
  });
});
