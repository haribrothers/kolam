import { expect, test } from "@playwright/test";
import { onPhone, openTemplate, sideways } from "./support/template-preview";
import { measureTouchTargets } from "./support/touch-targets";

test.describe("US-BLK-35 The dashboard's settings pages", () => {
  test("goes from the overview to each settings page and back in one app", async ({ page }) => {
    await openTemplate(page, "dashboard");
    await page.evaluate(() => {
      document.documentElement.dataset.stayed = "";
    });
    await page.getByRole("link", { name: "Settings" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Appearance" })).toBeVisible();
    for (const name of ["Profile", "Notifications", "Security"]) {
      await page.getByRole("link", { name }).click();
      await expect(page).toHaveURL(new RegExp(`/settings/${name.toLowerCase()}$`));
      await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
      await expect(page.getByText("Add this page’s settings here.")).toBeVisible();
    }
    await page.getByRole("link", { name: "Back to Lumen" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
    await expect(page.locator("html[data-stayed]")).toHaveCount(1);
  });

  test("keeps the density picked under Appearance on every page", async ({ page }) => {
    await openTemplate(page, "dashboard");
    const range = page.getByRole("button", { name: "Export" });
    await expect.poll(async () => (await range.boundingBox())?.height).toBe(38);
    await page.getByRole("link", { name: "Settings" }).click();
    await page.getByRole("radio", { name: "Compact" }).check();
    await page.getByRole("link", { name: "Back to Lumen" }).click();
    await expect.poll(async () => (await range.boundingBox())?.height).toBe(32);
    await page.reload();
    await expect.poll(async () => (await range.boundingBox())?.height).toBe(32);
  });

  test("keeps the sidebar collapsed from one page to the next", async ({ page }) => {
    await openTemplate(page, "dashboard");
    await page.getByRole("button", { name: "Collapse" }).click();
    const width = async () => (await page.locator("[data-slot=sidebar]").boundingBox())?.width ?? 0;
    await expect.poll(width).toBeLessThan(100);
    await page.getByRole("link", { name: "Reports" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Reports" })).toBeVisible();
    await expect.poll(width).toBeLessThan(100);
  });

  test("opens its links from a button on a phone, with targets of 44 px", async ({ browser }) => {
    await onPhone(browser, async (page) => {
      await openTemplate(page, "dashboard", "/settings/profile");
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      await page.getByRole("button", { name: "Open navigation" }).click();
      const sheet = page.getByRole("dialog");
      await expect(sheet.getByRole("link", { name: "Back to Lumen" })).toBeVisible();
      expect(await measureTouchTargets(page, "dashboard")).toEqual([]);
      await sheet.getByRole("link", { name: "Security" }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Security" })).toBeVisible();
      await expect(sheet).toHaveCount(0);
    });
  });
});
