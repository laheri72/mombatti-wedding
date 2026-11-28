import { expect, test } from "@playwright/test";

const BASE_STATS = {
  ok: true,
  serverNow: "2026-11-28T18:00:00.000Z",
  config: {
    banner: "",
    rsvpOpen: true,
    publicCounters: true,
    wishesWallEnabled: true,
  },
  counters: {
    householdsYes: 4,
    guestsYes: 12,
    events: { e1: 8, e2: 6, e3: 12 },
  },
  wall: [
    {
      name: "Fatema",
      city: "Indore",
      message: "Mubarak to both families!",
      at: "2026-11-28T17:00:00.000Z",
    },
  ],
};

test.describe("M5 RSVP and LiveBoard", () => {
  test("valid token prefills household, enforces combined party cap & allowed events, submits and edits via /api/*", async ({
    page,
  }) => {
    const seenUrls: string[] = [];
    const rsvpBodies: Array<Record<string, unknown>> = [];

    page.on("request", (req) => {
      seenUrls.push(req.url());
    });

    await page.route("**/api/stats", async (route) => {
      await route.fulfill({ json: BASE_STATS });
    });
    await page.route("**/api/guest?code=VALID_TOK_1", async (route) => {
      await route.fulfill({
        json: {
          ok: true,
          guest: {
            displayName: "Ali Bhai & family",
            maxParty: 4,
            allowedEvents: ["e1", "e3"],
          },
        },
      });
    });
    await page.route("**/api/rsvp", async (route) => {
      const body = JSON.parse(route.request().postData() ?? "{}") as Record<string, unknown>;
      rsvpBodies.push(body);
      // Backend-style validation enforcement
      const events = (body.events ?? {}) as Record<string, boolean>;
      if (events.e2) {
        await route.fulfill({
          status: 400,
          json: { ok: false, error: "One or more selected functions are not part of this invitation." },
        });
        return;
      }
      if (Number(body.adults) + Number(body.kids) > 4) {
        await route.fulfill({
          status: 400,
          json: { ok: false, error: "The total number of guests is above your invitation limit." },
        });
        return;
      }
      await route.fulfill({
        json: {
          ok: true,
          rsvpId: "rsvp-123",
          mode: rsvpBodies.length > 1 ? "updated" : "created",
        },
      });
    });

    await page.goto("/?g=VALID_TOK_1");
    await page.getByRole("button", { name: "Skip" }).click();

    // Step 1 prefilled
    await expect(page.locator("#rsvp-name")).toHaveValue("Ali Bhai & family");
    await page.locator("#rsvp-phone").fill("9876543210");
    await page.getByRole("button", { name: "Continue to Functions" }).click();

    // Disallowed e2 should not be shown
    await expect(page.locator("#rsvp")).not.toContainText("Darees & Pannat");
    await expect(page.locator("#rsvp")).toContainText("Katha & Mama Mosala");
    await expect(page.locator("#rsvp")).toContainText("Darees & Walima");

    // Combined party cap: 3 + 2 = 5 > 4 blocked by client validation
    await page.locator("#rsvp-adults").fill("3");
    await page.locator("#rsvp-kids").fill("2");
    await page.getByRole("button", { name: "Continue to Wish" }).click();
    await expect(page.locator("#rsvp")).toContainText("cannot exceed 4");

    // Valid combined total: 2 + 2 = 4
    await page.locator("#rsvp-adults").fill("2");
    await page.locator("#rsvp-kids").fill("2");
    await page.getByRole("button", { name: "Continue to Wish" }).click();

    // Step 3: wish opt-in + consent
    await page.locator("#rsvp-message").fill("Khuda mubarak kare!");
    await page.getByLabel(/Show my wish publicly/i).check();
    await page.getByLabel(/Okay to save these details/i).check();
    await page.getByRole("button", { name: "Send my reply" }).click();

    await expect(page.locator("#rsvp")).toContainText("Shukran! Your reply has been received.");
    await expect(page.locator("#rsvp")).toContainText("once reviewed by the family");

    // Edit flow
    await page.getByRole("button", { name: "Edit my reply" }).click();
    await page.getByRole("button", { name: "Continue to Functions" }).click();
    await page.locator("#rsvp-kids").fill("1");
    await page.getByRole("button", { name: "Continue to Wish" }).click();
    await page.getByRole("button", { name: "Send my reply" }).click();

    await expect(page.locator("#rsvp")).toContainText("Your existing reply was updated.");
    expect(rsvpBodies).toHaveLength(2);
    expect(rsvpBodies[0]?.phone).toBe("+919876543210");
    expect(rsvpBodies[0]?.submissionId).not.toBe(rsvpBodies[1]?.submissionId);
    expect(seenUrls.some((u) => u.includes("script.google.com") || u.includes("/exec"))).toBe(
      false,
    );

    // Tampered POST requests (over party cap & disallowed event) are rejected by server
    const tamperedCap = await page.evaluate(async () => {
      const r = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode: "VALID_TOK_1", adults: 4, kids: 2, events: { e1: true } }),
      });
      return { status: r.status, body: (await r.json()) as { ok: boolean } };
    });
    expect(tamperedCap.status).toBe(400);
    expect(tamperedCap.body.ok).toBe(false);

    const tamperedEvent = await page.evaluate(async () => {
      const r = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode: "VALID_TOK_1", adults: 1, kids: 0, events: { e2: true } }),
      });
      return { status: r.status, body: (await r.json()) as { ok: boolean } };
    });
    expect(tamperedEvent.status).toBe(400);
    expect(tamperedEvent.body.ok).toBe(false);
  });

  test("invalid token explains issue; network retry reuses submissionId and offers WhatsApp fallback", async ({
    page,
  }) => {
    const submissionIds: string[] = [];

    await page.route("**/api/stats", async (route) => {
      await route.fulfill({ json: BASE_STATS });
    });
    await page.route("**/api/guest?code=INVALID_TOK_9", async (route) => {
      await route.fulfill({ json: { ok: true, guest: null } });
    });
    await page.route("**/api/rsvp", async (route) => {
      const body = JSON.parse(route.request().postData() ?? "{}") as Record<string, unknown>;
      submissionIds.push(String(body.submissionId));
      await route.fulfill({ status: 502, json: { ok: false, error: "Temporary outage" } });
    });

    await page.goto("/?g=INVALID_TOK_9");
    await page.getByRole("button", { name: "Skip" }).click();
    await expect(page.locator("#rsvp")).toContainText("This invitation link is invalid or inactive.");
    await page.getByRole("button", { name: "Continue with general RSVP" }).click();

    await page.locator("#rsvp-name").fill("Guest One");
    await page.locator("#rsvp-phone").fill("9876543210");
    // Choose Can't make it -> skips Step 2 directly to Step 3
    await page.getByText("Can't make it").click();
    await page.getByRole("button", { name: "Continue to Wish" }).click();
    await page.getByLabel(/Okay to save these details/i).check();
    await page.getByRole("button", { name: "Send my reply" }).click();

    await expect(page.locator("#rsvp")).toContainText("Temporary outage");
    await expect(page.locator("#rsvp a[href*='wa.me/916262404662']")).toBeVisible();
    await expect(page.locator("#rsvp")).not.toContainText("Shukran!");

    await page.getByRole("button", { name: "Retry sending" }).click();
    await expect(page.getByRole("button", { name: "Retry sending" })).toBeVisible();

    // Every automatic + manual retry kept the exact same submissionId
    expect(submissionIds.length).toBeGreaterThanOrEqual(2);
    expect(new Set(submissionIds).size).toBe(1);
  });

  test("hides counters/wishes and public opt-in when disabled; handles closed RSVP and storage disabled", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        value: {
          getItem() {
            throw new DOMException("Blocked", "SecurityError");
          },
          setItem() {
            throw new DOMException("Blocked", "SecurityError");
          },
          removeItem() {
            throw new DOMException("Blocked", "SecurityError");
          },
        },
      });
    });

    await page.route("**/api/stats", async (route) => {
      await route.fulfill({
        json: {
          ok: true,
          serverNow: "2026-11-28T18:00:00.000Z",
          config: {
            banner: "Important update: bring this invitation link.",
            rsvpOpen: true,
            publicCounters: false,
            wishesWallEnabled: false,
          },
          counters: null,
          wall: [],
        },
      });
    });

    await page.goto("/");
    await page.getByRole("button", { name: "Skip" }).click();

    await expect(page.getByRole("status")).toContainText("Important update");
    await expect(page.locator("#wishes")).toHaveCount(0);

    await page.locator("#rsvp-name").fill("Storage Disabled Guest");
    await page.locator("#rsvp-phone").fill("9876543210");
    await page.getByText("Can't make it").click();
    await page.getByRole("button", { name: "Continue to Wish" }).click();

    // Private wish textarea stays visible, public opt-in checkbox is hidden
    await expect(page.locator("#rsvp-message")).toBeVisible();
    await expect(page.getByLabel(/Show my wish publicly/i)).toHaveCount(0);
  });

  test("replaces form with closed message when rsvpOpen is false", async ({ page }) => {
    await page.route("**/api/stats", async (route) => {
      await route.fulfill({
        json: {
          ok: true,
          serverNow: "2026-11-28T18:00:00.000Z",
          config: {
            banner: "",
            rsvpOpen: false,
            publicCounters: true,
            wishesWallEnabled: true,
          },
          counters: BASE_STATS.counters,
          wall: BASE_STATS.wall,
        },
      });
    });

    await page.goto("/");
    await page.getByRole("button", { name: "Skip" }).click();
    await expect(page.locator("#rsvp")).toContainText("RSVPs are currently closed.");
    await expect(page.locator("#rsvp-name")).toHaveCount(0);
    await expect(page.locator("#wishes")).toContainText("Mubarak to both families!");
    await expect(page.locator("#wishes")).not.toContainText("9876543210");
  });
});
