import { expect, test } from "@playwright/test";

const MOCK_STATS = {
  ok: true,
  serverNow: "2026-11-29T00:00:00.000Z",
  config: { banner: "", rsvpOpen: true, publicCounters: true, wishesWallEnabled: true },
  counters: { householdsYes: 1, guestsYes: 2, events: { e1: 2, e2: 2, e3: 2 } },
  wall: [],
};

test.describe("M6 envelope intro and motion tiers", () => {
  test("envelope opens on tap, completes <= 2.4s, and persists session memory across reload", async ({
    page,
  }) => {
    await page.route("**/api/stats", (route) => route.fulfill({ json: MOCK_STATS }));
    await page.goto("/");

    const dialog = page.locator('[data-section="envelope-intro"]');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Dawat Namo Moklo Che");
    await expect(dialog).toContainText("Tap to open");

    await page.getByRole("button", { name: /Dawat Namo Moklo Che/i }).click();
    await expect(dialog).toBeHidden({ timeout: 2500 });

    // Full motion tier renders gold dust canvas
    await expect(page.locator("canvas")).toHaveCount(1);

    // Session memory prevents replay on reload
    await page.reload();
    await expect(page.locator('[data-section="envelope-intro"]')).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("prefers-reduced-motion auto-skips envelope and disables particles", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.route("**/api/stats", (route) => route.fulfill({ json: MOCK_STATS }));
    await page.goto("/");

    await expect(page.locator('[data-section="envelope-intro"]')).toHaveCount(0);
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
