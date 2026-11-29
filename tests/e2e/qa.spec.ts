import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const MOCK_STATS = {
  ok: true,
  serverNow: "2026-11-29T00:00:00.000Z",
  config: {
    banner: "",
    rsvpOpen: true,
    publicCounters: true,
    wishesWallEnabled: true,
  },
  counters: {
    householdsYes: 5,
    guestsYes: 14,
    events: { e1: 10, e2: 8, e3: 14 },
  },
  wall: [
    {
      name: "Fatema",
      city: "Indore",
      message: "Allah bless both families with endless barakat!",
      at: "2026-11-28T18:00:00.000Z",
    },
  ],
};

test.describe("M7 Accessibility & Hardening QA", () => {
  test("passes axe WCAG 2.1 AA checks on envelope intro and opened page", async ({ page }) => {
    await page.route("**/api/stats", (route) => route.fulfill({ json: MOCK_STATS }));
    await page.goto("/");

    // Envelope dialog scan
    const envelopeScan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(envelopeScan.violations).toEqual([]);

    // Open via keyboard Enter on Skip
    await page.getByRole("button", { name: "Skip" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator('[data-section="envelope-intro"]')).toHaveCount(0);

    // Wait for shimmer/entrance transitions to settle before contrast check
    await page.waitForTimeout(300);

    // Full page scan (exclude third-party Google Maps iframe internals)
    const pageScan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .exclude("#venue iframe")
      .analyze();
    expect(pageScan.violations).toEqual([]);
  });

  test("primary touch targets are >= 48px and slow/2G connection selects lite tier", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "connection", {
        value: { saveData: true, effectiveType: "2g" },
        configurable: true,
      });
    });
    await page.route("**/api/stats", (route) => route.fulfill({ json: MOCK_STATS }));
    await page.route("**/api/guest?code=QA_TOK_1", (route) =>
      route.fulfill({
        json: {
          ok: true,
          guest: { displayName: "Ali Bhai & family", maxParty: 1, allowedEvents: ["e3"] },
        },
      }),
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/?g=QA_TOK_1");

    const envelope = page.locator('[data-section="envelope-intro"]');
    await expect(envelope).toHaveAttribute("data-motion-tier", "lite");

    const skipBox = await page.getByRole("button", { name: "Skip" }).boundingBox();
    expect(skipBox?.height ?? 0).toBeGreaterThanOrEqual(48);

    await page.getByRole("button", { name: "Skip" }).click();

    // Lite tier must not render gold-dust canvas
    await expect(page.locator("canvas")).toHaveCount(0);

    // Primary hero & RSVP touch targets >= 48px
    for (const selector of [
      '#top a[href="#programme"]',
      '#top a[href="#venue"]',
      '#top a[href="#rsvp"]',
      "#rsvp button",
    ]) {
      const box = await page.locator(selector).first().boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(48);
    }
  });

  test("verifies approved family spelling, Shaadi ribbon, and absence of unapproved text", async ({
    page,
  }) => {
    await page.route("**/api/stats", (route) => route.fulfill({ json: MOCK_STATS }));
    await page.goto("/");
    await page.getByRole("button", { name: "Skip" }).click();

    const bodyText = await page.locator("body").innerText();
    expect(bodyText).toContain("Mufaddal Bhai Mombatti wala");
    expect(bodyText).toContain("Mombatti wala family na salaam");
    expect(bodyText).not.toContain("Mumbaiwala");

    const programmeText = await page.locator("#programme").innerText();
    expect(programmeText).toMatch(/shaadi/i);
    expect(programmeText).not.toMatch(/\bNikah\b/i);
  });
});
