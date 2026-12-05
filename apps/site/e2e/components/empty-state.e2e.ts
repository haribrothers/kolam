import { expect, test } from "@playwright/test";

test.describe("US-CMP-26 EmptyState", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/empty-state");
    await expect(page.locator("main[data-ready]")).toBeVisible();
  });

  test("shows each variant's words and main action", async ({ page }) => {
    const invoices = page.getByRole("region", { name: "Invoices" });
    await expect(invoices).toContainText("No invoices yet");
    await expect(invoices).toContainText("Create one, or import from a spreadsheet.");
    await expect(invoices.getByRole("button", { name: "New invoice" })).toBeVisible();

    const results = page.getByRole("region", { name: "Search results" });
    await expect(results).toContainText('No matches for "zebra"');
    await expect(results).toContainText("Try fewer filters or another word.");
    await expect(results.getByRole("button", { name: "Clear filters" })).toBeVisible();

    const members = page.getByRole("region", { name: "Members" });
    await expect(members).toContainText("Couldn't load members");
    await expect(members).toContainText("Check your connection and try again.");
    await expect(members.getByRole("button", { name: "Retry" })).toBeVisible();

    const billing = page.getByRole("region", { name: "Billing" });
    await expect(billing).toContainText("Only owners can see billing");
    await expect(billing).toContainText("Ask Asha Kumar for access.");
  });

  test("makes the main action the first Tab stop", async ({ page }) => {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "New invoice" })).toBeFocused();
  });

  test("is centred and at most 360 px wide", async ({ page }) => {
    const box = await page.locator("[data-slot=empty-state]").first().boundingBox();
    const parent = await page.getByRole("region", { name: "Invoices" }).boundingBox();
    expect(box?.width).toBeLessThanOrEqual(360);
    if (box && parent) {
      const left = box.x - parent.x;
      const right = parent.x + parent.width - (box.x + box.width);
      expect(Math.abs(left - right)).toBeLessThanOrEqual(1);
    }
  });
});
