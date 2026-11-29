import { describe, expect, it, vi } from "vitest";
import { callGas, TOKEN_RE, type Env } from "../../functions/_lib/gas";
import { onRequestGet as onGetStats } from "../../functions/api/stats";
import { onRequestGet as onGetGuest } from "../../functions/api/guest";
import { onRequestPost as onPostRsvp } from "../../functions/api/rsvp";
import {
  onRequestGet as onGetAdmin,
  onRequestPost as onPostAdmin,
} from "../../functions/api/admin";

function makeContext<E = Env>(request: Request, env: E) {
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

describe("TOKEN_RE", () => {
  it("accepts 8-64 char alphanumeric, underscore, and hyphen tokens", () => {
    expect(TOKEN_RE.test("ABCD1234")).toBe(true);
    expect(TOKEN_RE.test("A1B2C3D4E5F678901234567890123456")).toBe(true);
    expect(TOKEN_RE.test("ali_fam-2027")).toBe(true);
    expect(TOKEN_RE.test("a".repeat(64))).toBe(true);
  });

  it("rejects too short, too long, or invalid character tokens", () => {
    expect(TOKEN_RE.test("short7")).toBe(false);
    expect(TOKEN_RE.test("a".repeat(65))).toBe(false);
    expect(TOKEN_RE.test("bad$token")).toBe(false);
    expect(TOKEN_RE.test("space token")).toBe(false);
  });
});

describe("callGas & /api/* Pages Functions", () => {
  it("returns 503 when GAS_WEBAPP_URL is missing", async () => {
    const res = await callGas({}, { action: "stats" });
    expect(res.status).toBe(503);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toEqual({
      ok: false,
      error: "RSVP service is not configured.",
    });
  });

  it("returns 502 JSON when upstream returns HTTP 200 HTML instead of JSON", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response("<html><body>Google Sign-In</body></html>", { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await callGas(
      { GAS_WEBAPP_URL: "https://script.google.com/macros/s/test/exec" },
      { action: "stats" },
    );

    expect(res.status).toBe(502);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toEqual({
      ok: false,
      error: "RSVP service returned an invalid response.",
    });
    vi.unstubAllGlobals();
  });

  it("returns 502 JSON when upstream network fetch throws", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));

    const res = await callGas(
      { GAS_WEBAPP_URL: "https://script.google.com/macros/s/test/exec" },
      { action: "stats" },
    );

    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({
      ok: false,
      error: "RSVP service is temporarily unavailable.",
    });
    vi.unstubAllGlobals();
  });

  it("/api/stats calls GAS with redirect follow and sends Cache-Control: public, s-maxage=20", async () => {
    const payload = {
      ok: true,
      serverNow: "2026-11-28T12:00:00.000Z",
      config: { banner: "", rsvpOpen: true, publicCounters: true, wishesWallEnabled: true },
      counters: { householdsYes: 1, guestsYes: 3, events: { e1: 3, e2: 3, e3: 3 } },
      wall: [],
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(payload), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await onGetStats(
      makeContext(new Request("https://example.pages.dev/api/stats"), {
        GAS_WEBAPP_URL: "https://script.google.com/macros/s/test/exec",
      }),
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(calledUrl).toBe("https://script.google.com/macros/s/test/exec?action=stats");
    expect(calledInit.redirect).toBe("follow");
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("public, s-maxage=20");
    expect(await res.json()).toEqual(payload);
    vi.unstubAllGlobals();
  });

  it("/api/guest short-circuits invalid tokens without calling GAS and forwards valid tokens", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true, guest: { displayName: "Ali", maxParty: 4, allowedEvents: ["e3"] } }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const env = { GAS_WEBAPP_URL: "https://script.google.com/macros/s/test/exec" };

    const invalidRes = await onGetGuest(
      makeContext(new Request("https://example.pages.dev/api/guest?code=bad!"), env),
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await invalidRes.json()).toEqual({ ok: true, guest: null });

    const validRes = await onGetGuest(
      makeContext(new Request("https://example.pages.dev/api/guest?code=ali_fam-01"), env),
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(validRes.headers.get("Cache-Control")).toBe("no-store");
    expect(await validRes.json()).toEqual({
      ok: true,
      guest: { displayName: "Ali", maxParty: 4, allowedEvents: ["e3"] },
    });
    vi.unstubAllGlobals();
  });

  it("/api/rsvp validates body size, JSON, and inviteCode token format before forwarding as text/plain", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true, rsvpId: "id1", mode: "created" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const env = { GAS_WEBAPP_URL: "https://script.google.com/macros/s/test/exec" };

    const tooLarge = await onPostRsvp(
      makeContext(
        new Request("https://example.pages.dev/api/rsvp", {
          method: "POST",
          body: "x".repeat(16001),
        }),
        env,
      ),
    );
    expect(tooLarge.status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();

    const badJson = await onPostRsvp(
      makeContext(
        new Request("https://example.pages.dev/api/rsvp", {
          method: "POST",
          body: "{not-json",
        }),
        env,
      ),
    );
    expect(badJson.status).toBe(400);

    const badToken = await onPostRsvp(
      makeContext(
        new Request("https://example.pages.dev/api/rsvp", {
          method: "POST",
          body: JSON.stringify({ inviteCode: "bad!", name: "Ali" }),
        }),
        env,
      ),
    );
    expect(badToken.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();

    const okRes = await onPostRsvp(
      makeContext(
        new Request("https://example.pages.dev/api/rsvp", {
          method: "POST",
          body: JSON.stringify({ inviteCode: "ali_fam-01", name: "Ali" }),
        }),
        env,
      ),
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe("POST");
    expect(init.redirect).toBe("follow");
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("text/plain;charset=UTF-8");
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("Cache-Control")).toBe("no-store");
    vi.unstubAllGlobals();
  });

  it("/api/admin enforces ADMIN_KEY (503 when unconfigured, 401 on mismatch) and forwards valid bulk_add/list requests", async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ ok: true, guests: [], summary: { total: 0 } }), { status: 200 }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const noKeyRes = await onGetAdmin(
      makeContext(new Request("https://example.pages.dev/api/admin"), {
        GAS_WEBAPP_URL: "https://script.google.com/macros/s/test/exec",
      }),
    );
    expect(noKeyRes.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();

    const env = {
      GAS_WEBAPP_URL: "https://script.google.com/macros/s/test/exec",
      ADMIN_KEY: "secret-family-pin",
    };

    const badKeyRes = await onGetAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          headers: { "X-Admin-Key": "wrong-pin" },
        }),
        env,
      ),
    );
    expect(badKeyRes.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();

    const listRes = await onGetAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          headers: { "X-Admin-Key": "secret-family-pin" },
        }),
        env,
      ),
    );
    expect(listRes.status).toBe(200);
    expect(listRes.headers.get("Cache-Control")).toBe("no-store");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const addRes = await onPostAdmin(
      makeContext(
        new Request("https://example.pages.dev/api/admin", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Admin-Key": "secret-family-pin",
          },
          body: JSON.stringify({ action: "admin_bulk_add", names: ["Ali Bhai & family"] }),
        }),
        env,
      ),
    );
    expect(addRes.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });
});
