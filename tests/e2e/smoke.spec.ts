import { expect, test } from "@playwright/test";

test.describe("M2 scaffold smoke", () => {
  test("renders shell with SEO/OG tags, permissive robots.txt, and zero console errors", async ({
    page,
    request,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain("Allow: /");
    expect(robotsText).not.toContain("Disallow: /");

    await page.goto("/");

    const robotsMeta = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robotsMeta).toBe("noindex,nofollow");

    const ogImage = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(ogImage).toMatch(/^https:\/\/.+\/og\/wedding-cover\.jpg$/);

    await expect(page.getByRole("heading", { level: 1 })).toContainText("Mulla Mohammed weds Fatema");
    await expect(page.locator("#programme")).toContainText("Darees & Walima");
    await expect(page.locator("#programme")).toContainText("Nikah");
    await expect(page.locator("#venue")).toContainText("Mazaar e Najmi, Ujjain");

    expect(errors).toEqual([]);
  });

  for (const width of [360, 390, 768, 1280]) {
    test(`has no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    });
  }
});
