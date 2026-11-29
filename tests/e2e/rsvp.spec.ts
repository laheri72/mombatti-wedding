import { expect, test } from "@playwright/test";

const BASE_STATS = {
  ok: true,
  serverNow: "2026-11-28T18:00:00.000Z",
  config: {
    banner: "",
    rsvpOpen: true,
    publicCounters: false,
    wishesWallEnabled: false,
  },
  counters: null,
  wall: [],
};

test.describe("1-Tap Token RSVP, Read-Only Bare Card & /admin", () => {
  test("bare link without ?g= is read-only with zero inputs or write buttons", async ({ page }) => {
    const rsvpCalls: string[] = [];
    page.on("request", (req) => {
      if (req.url().includes("/api/rsvp")) rsvpCalls.push(req.url());
    });

    await page.route("**/api/stats", (route) => route.fulfill({ json: BASE_STATS }));
    await page.goto("/#rsvp");
    await page.getByRole("button", { name: "Skip" }).click();

    await expect(page.locator("#rsvp")).toContainText(
      "Kindly reply using the personal invitation link sent to you on WhatsApp.",
    );
    await expect(page.locator("#rsvp input")).toHaveCount(0);
    await expect(page.locator("#rsvp button")).toHaveCount(0);
    expect(rsvpCalls).toEqual([]);
  });

  test("valid ?g=TOKEN shows 1-tap Yes/No buttons (no phone/headcount), saves, and toggles response", async ({
    page,
  }) => {
    const seenUrls: string[] = [];
    const rsvpBodies: Array<Record<string, unknown>> = [];

    page.on("request", (req) => seenUrls.push(req.url()));

    await page.route("**/api/stats", (route) => route.fulfill({ json: BASE_STATS }));
    await page.route("**/api/guest?code=VALID_TOK_1", (route) =>
      route.fulfill({
        json: {
          ok: true,
          guest: {
            displayName: "Ali Bhai & family",
            maxParty: 1,
            allowedEvents: ["e1", "e2", "e3"],
            currentStatus: null,
          },
        },
      }),
    );
    await page.route("**/api/rsvp", async (route) => {
      const body = JSON.parse(route.request().postData() ?? "{}") as Record<string, unknown>;
      rsvpBodies.push(body);
      await route.fulfill({
        json: {
          ok: true,
          rsvpId: "rsvp-123",
          mode: rsvpBodies.length > 1 ? "updated" : "created",
        },
      });
    });

    await page.goto("/?g=VALID_TOK_1");
    await expect(page.locator('[data-section="envelope-intro"]')).toContainText(
      "Ali Bhai & family",
    );
    await page.getByRole("button", { name: "Skip" }).click();

    await expect(page.locator("#rsvp")).toContainText("Assalamo Alaikum, Ali Bhai & family");
    await expect(page.locator("#rsvp input")).toHaveCount(0);

    // 1-tap Yes
    await page.getByRole("button", { name: "Yes, Inshallah" }).click();
    await expect(page.locator("#rsvp")).toContainText("Shukran, Ali Bhai & family!");
    await expect(page.locator("#rsvp")).toContainText("Your response: Yes, Inshallah");

    expect(rsvpBodies[0]).toMatchObject({
      inviteCode: "VALID_TOK_1",
      status: "yes",
      adults: 1,
      kids: 0,
      events: { e1: false, e2: false, e3: true },
    });

    // Change response to No
    await page.getByRole("button", { name: "Change response" }).click();
    await page.getByRole("button", { name: "Can't make it" }).click();
    await expect(page.locator("#rsvp")).toContainText("We'll miss you. Your duas mean a lot.");
    await expect(page.locator("#rsvp")).toContainText("Your response: Can't make it");

    expect(rsvpBodies).toHaveLength(2);
    expect(rsvpBodies[1]).toMatchObject({ inviteCode: "VALID_TOK_1", status: "no", adults: 0 });
    expect(seenUrls.some((u) => u.includes("script.google.com") || u.includes("/exec"))).toBe(
      false,
    );
  });

  test("re-opening a ?g=TOKEN with prior reply shows saved state immediately; invalid token and retry fallback work", async ({
    page,
  }) => {
    await page.route("**/api/stats", (route) => route.fulfill({ json: BASE_STATS }));
    await page.route("**/api/guest?code=RETURN_TOK_2", (route) =>
      route.fulfill({
        json: {
          ok: true,
          guest: {
            displayName: "Mustafa Rampurawala",
            maxParty: 1,
            allowedEvents: ["e3"],
            currentStatus: "yes",
          },
        },
      }),
    );

    await page.goto("/?g=RETURN_TOK_2");
    await page.getByRole("button", { name: "Skip" }).click();
    await expect(page.locator("#rsvp")).toContainText("Shukran, Mustafa Rampurawala!");

    // Invalid token shows calm WhatsApp contact without fallback write form
    await page.route("**/api/guest?code=INVALID_TOK_9", (route) =>
      route.fulfill({ json: { ok: true, guest: null } }),
    );
    await page.goto("/?g=INVALID_TOK_9");
    await expect(page.locator("#rsvp")).toContainText(
      "This personal invitation link is invalid or inactive.",
    );
    await expect(page.locator("#rsvp a[href*='wa.me/916262404662']")).toBeVisible();
    await expect(page.locator("#rsvp button")).toHaveCount(0);
  });

  test("network failure reuses submissionId and shows WhatsApp fallback; closed RSVP hides buttons", async ({
    page,
  }) => {
    const submissionIds: string[] = [];
    await page.route("**/api/stats", (route) => route.fulfill({ json: BASE_STATS }));
    await page.route("**/api/guest?code=RETRY_TOK_3", (route) =>
      route.fulfill({
        json: {
          ok: true,
          guest: { displayName: "Hatim Bhai", maxParty: 1, allowedEvents: ["e3"] },
        },
      }),
    );
    await page.route("**/api/rsvp", async (route) => {
      const body = JSON.parse(route.request().postData() ?? "{}") as Record<string, unknown>;
      submissionIds.push(String(body.submissionId));
      await route.fulfill({ status: 502, json: { ok: false, error: "Temporary outage" } });
    });

    await page.goto("/?g=RETRY_TOK_3");
    await page.getByRole("button", { name: "Skip" }).click();
    await page.getByRole("button", { name: "Yes, Inshallah" }).click();

    await expect(page.locator("#rsvp")).toContainText("Temporary outage");
    await expect(page.locator("#rsvp a[href*='wa.me/916262404662']")).toBeVisible();
    await page.getByRole("button", { name: "Try again" }).click();
    expect(submissionIds.length).toBeGreaterThanOrEqual(2);
    expect(new Set(submissionIds).size).toBe(1);

    // Closed RSVP
    await page.route("**/api/stats", (route) =>
      route.fulfill({
        json: {
          ...BASE_STATS,
          config: { ...BASE_STATS.config, rsvpOpen: false },
        },
      }),
    );
    await page.goto("/?g=RETRY_TOK_3");
    await expect(page.locator("#rsvp")).toContainText("RSVPs are currently closed.");
    await expect(page.locator("#rsvp button")).toHaveCount(0);
  });

  test("/admin unlocks with passcode, bulk-generates personal links, and toggles Sent state", async ({
    page,
  }) => {
    const guestRows = [
      {
        code: "ABC1234567",
        displayName: "Fatema Rampurawala",
        maxParty: 1,
        active: true,
        notes: "",
        sent: false,
        status: null as "yes" | "no" | null,
        totalGuests: 0,
        updatedAt: "",
      },
    ];

    await page.route("**/api/stats", (route) => route.fulfill({ json: BASE_STATS }));
    await page.route("**/api/admin", async (route) => {
      const key = route.request().headers()["x-admin-key"];
      if (key !== "test-pin-99") {
        await route.fulfill({ status: 401, json: { ok: false, error: "Invalid admin passcode." } });
        return;
      }

      if (route.request().method() === "GET") {
        await route.fulfill({
          json: {
            ok: true,
            guests: guestRows,
            summary: {
              total: guestRows.length,
              sent: guestRows.filter((g) => g.sent).length,
              yes: 0,
              no: 0,
              pending: guestRows.length,
            },
          },
        });
        return;
      }

      const body = JSON.parse(route.request().postData() ?? "{}") as {
        action: string;
        names?: string[];
        code?: string;
        sent?: boolean;
      };

      if (body.action === "admin_bulk_add") {
        const added = (body.names ?? []).map((name, i) => {
          const code = `NEWTOK000${i + 1}`;
          guestRows.push({
            code,
            displayName: name,
            maxParty: 1,
            active: true,
            notes: "",
            sent: false,
            status: null,
            totalGuests: 0,
            updatedAt: "",
          });
          return { code, displayName: name };
        });
        await route.fulfill({ json: { ok: true, added, skippedDuplicates: [] } });
        return;
      }

      if (body.action === "admin_update") {
        const row = guestRows.find((g) => g.code === body.code);
        if (row && typeof body.sent === "boolean") row.sent = body.sent;
        await route.fulfill({
          json: { ok: true, code: body.code, sent: Boolean(row?.sent), active: true },
        });
      }
    });

    await page.goto("/admin");
    await page.locator("#admin-key").fill("test-pin-99");
    await page.getByRole("button", { name: "Unlock Guest Manager" }).click();

    await expect(page.getByText("Fatema Rampurawala")).toBeVisible();

    await page
      .getByLabel("Guest names, one per line")
      .fill("Ali Bhai & family\nShabbir Bhai");
    await page.getByRole("button", { name: "Generate Personal Links" }).click();

    await expect(page.getByText("Created 2 personal invite link(s).")).toBeVisible();
    await expect(page.getByText("Ali Bhai & family")).toBeVisible();
    await expect(page.locator('a[href*="wa.me/?text="]').first()).toBeVisible();

    await page.getByRole("button", { name: "Mark Sent" }).first().click();
    await expect(page.getByRole("button", { name: "Mark Unsent" }).first()).toBeVisible();
  });
});
