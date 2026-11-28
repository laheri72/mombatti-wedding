import fs from "node:fs";
import { expect, test } from "@playwright/test";

for (const timezoneId of ["UTC", "Europe/London", "Asia/Kolkata"] as const) {
  test(`displays IST dates and times identically when browser timezone is ${timezoneId}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ timezoneId });
    const page = await context.newPage();

    await page.goto("/");
    const skipBtn = page.getByRole("button", { name: "Skip" });
    if (await skipBtn.isVisible()) {
      await skipBtn.click();
    }

    await expect(page.locator("#top")).toContainText("14");
    await expect(page.locator("#top")).toContainText("At 12:30 PM");

    const programme = page.locator("#programme");
    await expect(programme).toContainText("Wednesday, 13 January 2027");
    await expect(programme).toContainText("10:00 AM IST");
    await expect(programme).toContainText("7:30 PM IST");
    await expect(programme).toContainText("Thursday, 14 January 2027");
    await expect(programme).toContainText("12:30 PM IST");

    await context.close();
  });
}

test("countdown ticks and calendar downloads omit DTEND while Google Cal uses 1h placeholder", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2027-01-14T06:59:58.000Z") }); // 12:29:58 PM IST
  await page.goto("/");
  const skipBtn = page.getByRole("button", { name: "Skip" });
  if (await skipBtn.isVisible()) {
    await skipBtn.click();
  }

  const countdownRegion = page.locator("#top [role='region']");
  await expect(countdownRegion).toContainText("02");

  await page.clock.runFor(2000);
  await expect(countdownRegion).toContainText("Happening today — 12:30 PM IST");

  // Combined 3-event .ics download
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Add all 3 functions to calendar (.ics)" }).click(),
  ]);
  const downloadPath = await download.path();
  expect(downloadPath).toBeTruthy();
  const icsContent = fs.readFileSync(downloadPath!, "utf8");
  expect(icsContent).toContain("DTSTART:20270113T043000Z");
  expect(icsContent).toContain("DTSTART:20270113T140000Z");
  expect(icsContent).toContain("DTSTART:20270114T070000Z");
  expect(icsContent).not.toContain("DTEND");

  // Google Calendar link check for e3
  const gcalHref = await page
    .getByRole("link", { name: "Add Darees & Walima to Google Calendar" })
    .getAttribute("href");
  expect(gcalHref).toContain("dates=20270114T070000Z%2F20270114T080000Z");
});
