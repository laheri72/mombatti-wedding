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
    await expect(page.getByTestId("envelope-guest-note")).toHaveCount(0);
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
            note: "Warm welcome from Ujjain — see you at Katha!",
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
    await expect(page.getByTestId("envelope-guest-note")).toContainText(
      "Warm welcome from Ujjain — see you at Katha!",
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

  test("/admin unlocks via HttpOnly login, bulk-generates links, edits details, overrides status, and saves event settings", async ({
    page,
  }) => {
    interface Row {
      code: string;
      displayName: string;
      expectedGuests: number;
      maxParty: number;
      active: boolean;
      archived: boolean;
      notes: string;
      sent: boolean;
      sentAt: string | null;
      status: "yes" | "no" | null;
      totalGuests: number;
      respondedAt: string | null;
      replySource: "guest" | "admin" | null;
      createdAt: string;
      updatedAt: string;
    }

    const guestRows: Row[] = [
      {
        code: "ABC1234567",
        displayName: "Fatema Rampurawala",
        expectedGuests: 1,
        maxParty: 1,
        active: true,
        archived: false,
        notes: "",
        sent: false,
        sentAt: null,
        status: null,
        totalGuests: 0,
        respondedAt: null,
        replySource: null,
        createdAt: "2026-11-29T12:00:00.000+05:30",
        updatedAt: "2026-11-29T12:00:00.000+05:30",
      },
    ];
    let authed = false;
    const configState = { rsvpOpen: true, banner: "", publicCounters: true };

    await page.route("**/api/stats", (route) => route.fulfill({ json: BASE_STATS }));
    await page.route("**/api/admin", async (route) => {
      if (route.request().method() === "GET") {
        if (!authed) {
          await route.fulfill({ status: 401, json: { ok: false, error: "Invalid admin passcode." } });
          return;
        }
        const activeList = guestRows.filter((g) => !g.archived);
        await route.fulfill({
          json: {
            ok: true,
            guests: guestRows,
            summary: {
              total: activeList.length,
              sent: activeList.filter((g) => g.sent).length,
              yes: activeList.filter((g) => g.status === "yes").length,
              no: activeList.filter((g) => g.status === "no").length,
              pending: activeList.filter((g) => !g.status && g.active).length,
              archived: guestRows.filter((g) => g.archived).length,
              expectedHeadcount: activeList.reduce((s, g) => s + g.expectedGuests, 0),
              confirmedHeadcount: activeList
                .filter((g) => g.status === "yes")
                .reduce((s, g) => s + g.totalGuests, 0),
            },
            config: configState,
          },
        });
        return;
      }

      const body = JSON.parse(route.request().postData() ?? "{}") as {
        action: string;
        passcode?: string;
        names?: string[];
        code?: string;
        sent?: boolean;
        displayName?: string;
        expectedGuests?: number;
        notes?: string;
        status?: "yes" | "no" | "pending";
        rsvpOpen?: boolean;
        banner?: string;
      };

      if (body.action === "admin_login") {
        if (body.passcode !== "test-pin-99") {
          await route.fulfill({ status: 401, json: { ok: false, error: "Invalid admin passcode." } });
          return;
        }
        authed = true;
        await route.fulfill({ json: { ok: true } });
        return;
      }

      if (body.action === "admin_logout") {
        authed = false;
        await route.fulfill({ json: { ok: true } });
        return;
      }

      if (!authed) {
        await route.fulfill({ status: 401, json: { ok: false, error: "Invalid admin passcode." } });
        return;
      }

      if (body.action === "admin_bulk_add") {
        const added = (body.names ?? []).map((name, i) => {
          const code = `NEWTOK000${i + 1}`;
          guestRows.push({
            code,
            displayName: name,
            expectedGuests: 1,
            maxParty: 1,
            active: true,
            archived: false,
            notes: "",
            sent: false,
            sentAt: null,
            status: null,
            totalGuests: 0,
            respondedAt: null,
            replySource: null,
            createdAt: `2026-11-29T12:0${i + 1}:00.000+05:30`,
            updatedAt: `2026-11-29T12:0${i + 1}:00.000+05:30`,
          });
          return { code, displayName: name };
        });
        await route.fulfill({ json: { ok: true, added, skippedDuplicates: [] } });
        return;
      }

      if (body.action === "admin_config") {
        if (typeof body.rsvpOpen === "boolean") configState.rsvpOpen = body.rsvpOpen;
        if (typeof body.banner === "string") configState.banner = body.banner;
        await route.fulfill({ json: { ok: true, config: configState } });
        return;
      }

      if (body.action === "admin_history") {
        await route.fulfill({
          json: {
            ok: true,
            code: body.code,
            history: [
              {
                id: "h1",
                oldStatus: "pending",
                newStatus: "yes",
                totalGuests: 3,
                actor: "admin",
                note: "Updated by host",
                createdAt: "2026-11-29T12:15:00.000+05:30",
              },
            ],
          },
        });
        return;
      }

      if (body.action === "admin_delete" && body.code) {
        const idx = guestRows.findIndex((g) => g.code === body.code);
        if (idx !== -1) guestRows.splice(idx, 1);
        await route.fulfill({ json: { ok: true, deletedCode: body.code } });
        return;
      }

      if (body.action === "admin_update") {
        const row = guestRows.find((g) => g.code === body.code);
        if (row) {
          if (typeof body.sent === "boolean") row.sent = body.sent;
          if (typeof body.displayName === "string") row.displayName = body.displayName;
          if (typeof body.expectedGuests === "number") {
            row.expectedGuests = body.expectedGuests;
            row.maxParty = body.expectedGuests;
          }
          if (typeof body.notes === "string") row.notes = body.notes;
          if (body.status === "yes") {
            row.status = "yes";
            row.totalGuests = row.expectedGuests;
            row.replySource = "admin";
            row.respondedAt = "2026-11-29T12:15:00.000+05:30";
          } else if (body.status === "no") {
            row.status = "no";
            row.totalGuests = 0;
            row.replySource = "admin";
            row.respondedAt = "2026-11-29T12:15:00.000+05:30";
          }
        }
        await route.fulfill({
          json: { ok: true, code: body.code, sent: Boolean(row?.sent), active: Boolean(row?.active), guest: row },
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

    // Manage drawer: edit headcount + host override + direct delete guest
    await page.getByRole("button", { name: "Manage" }).first().click();
    await page.getByRole("button", { name: "Mark Yes" }).click();
    await expect(page.getByText("updated by host")).toBeVisible();

    await page.getByRole("button", { name: "Delete Guest" }).click();
    await page.getByRole("button", { name: "Confirm Delete" }).click();
    await expect(page.getByText("Guest List (2)")).toBeVisible();

    // Event Settings save
    await page.getByRole("button", { name: "Edit Settings" }).click();
    await page.locator("#admin-banner-input").fill("Shuttle available at main gate");
    await page.getByRole("button", { name: "Save Settings" }).click();
    await expect(page.getByText("Event settings saved.")).toBeVisible();
  });
});
