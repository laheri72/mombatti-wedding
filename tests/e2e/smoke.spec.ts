import { expect, test } from "@playwright/test";

test.describe("M3 static invitation", () => {
  test("renders authentic assets, SEO/OG tags, permissive robots.txt, and zero console errors", async ({
    page,
    request,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.route("**/api/stats", async (route) => {
      await route.fulfill({
        json: {
          ok: true,
          serverNow: "2026-11-28T18:00:00.000Z",
          config: {
            banner: "",
            rsvpOpen: true,
            publicCounters: true,
            wishesWallEnabled: true,
          },
          counters: {
            householdsYes: 0,
            guestsYes: 0,
            events: { e1: 0, e2: 0, e3: 0 },
          },
          wall: [],
        },
      });
    });

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain("Allow: /");
    expect(robotsText).not.toContain("Disallow: /");

    await page.goto("/", { waitUntil: "networkidle" });

    const robotsMeta = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robotsMeta).toBe("noindex,nofollow");

    const ogImage = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(ogImage).toMatch(/^https:\/\/.+\/og\/wedding-cover\.jpg$/);

    await expect(page.getByRole("heading", { level: 1 })).toContainText("Mulla Mohammed weds Fatema");
    await expect(page.locator("#top")).toContainText("January");
    await expect(page.locator("#top")).toContainText("14");
    await expect(page.locator("#top")).toContainText("12:30 PM");
    await expect(page.locator("#top")).toContainText("Mazaar e Najmi, Ujjain");

    await expect(page.locator("#programme")).toContainText("Katha & Mama Mosala");
    await expect(page.locator("#programme")).toContainText("Darees & Pannat");
    await expect(page.locator("#programme")).toContainText("Darees & Walima");
    await expect(page.locator("#programme")).toContainText("Shaadi");
    await expect(page.locator("#venue")).toContainText("Mazaar e Najmi, Ujjain");
    await expect(page.locator('#venue a[href*="maps.app.goo.gl"]')).toBeVisible();
    await expect(page.locator("#venue iframe")).toHaveAttribute(
      "src",
      /https:\/\/www\.google\.com\/maps\/embed/,
    );
    await expect(page.locator("#message")).toContainText("Assalamo Alaikum Ya Habibi!");

    // Scroll each image into view so lazy-loaded below-the-fold images finish loading
    const imgs = page.locator("img");
    const count = await imgs.count();
    for (let i = 0; i < count; i++) {
      await imgs.nth(i).scrollIntoViewIfNeeded();
    }
    await page.waitForFunction(() =>
      Array.from(document.querySelectorAll("img")).every(
        (img) => img.complete && img.naturalWidth > 0,
      ),
    );
    await page.evaluate(() => window.scrollTo(0, 0));

    const brokenImgs = await page.evaluate(() =>
      Array.from(document.querySelectorAll("img"))
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute("src")),
    );
    expect(brokenImgs).toEqual([]);
    expect(errors).toEqual([]);
  });

  for (const width of [320, 360, 390, 768, 1280]) {
    test(`has no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
    const skipBtn = page.getByRole("button", { name: "Skip" });
    if (await skipBtn.isVisible()) {
      await skipBtn.click();
    }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    });
  }
});
