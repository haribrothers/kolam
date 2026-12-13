import { expect, test } from "@playwright/test";
import { openTables, preview } from "./support/tables-gallery";

test.describe("US-DATA-28 Group rows and edit cells in the data table", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("groups by plan with counts and totals, and regroups by status", async ({ page }) => {
    await openTables(page, "#table-grouping");
    const card = preview(page, "table-grouping");
    const business = card.getByRole("button", { name: /^Business/ });
    await expect(business).toHaveAttribute("aria-expanded", "true");
    const businessRow = business.locator("xpath=ancestor::tr");
    await expect(businessRow).toContainText("5 customers");
    await expect(businessRow).toContainText("$14,850");
    await expect(card.getByText("24 customers in 3 groups")).toBeVisible();

    await card.getByRole("combobox", { name: "Group by" }).click();
    await page.getByRole("option", { name: "Status" }).click();
    await expect(card.getByRole("button", { name: /^Past due/ })).toBeVisible();
    await expect(card.getByText("24 customers in 4 groups")).toBeVisible();
    await card.getByRole("button", { name: "Expand all" }).click();
    await expect(card.getByText("Meera Iyer")).toBeVisible();
  });

  test("edits a number in place, refuses text, and saves from the save bar", async ({ page }) => {
    await openTables(page, "#table-inline-editing");
    const card = preview(page, "table-inline-editing");
    const pro = card.locator("td", { hasText: "₹1,499" });
    await pro.dblclick();
    const editor = card.getByRole("textbox");
    await editor.fill("abc");
    await editor.press("Enter");
    await expect(card.getByText("Enter a number")).toBeVisible();
    await expect(editor).toHaveAttribute("aria-invalid", "true");
    await editor.press("Escape");
    await expect(card.getByRole("textbox")).toHaveCount(0);
    await expect(pro).toBeFocused();

    await pro.press("Enter");
    await card.getByRole("textbox").fill("1,599");
    await card.getByRole("textbox").press("Enter");
    await expect(card.locator("td[data-edited]")).toHaveCount(1);
    await expect(card.getByRole("status").filter({ hasText: "1 change" })).toBeVisible();
    await card.getByRole("button", { name: "Save changes" }).click();
    await expect(card.getByText("Saved 1 change")).toBeVisible();
    await expect(card.locator("td", { hasText: "₹1,599" })).toBeVisible();
    await expect(card.locator("td[data-edited]")).toHaveCount(0);
  });

  test("moves to the next cell with Tab and discards changes", async ({ page }) => {
    await openTables(page, "#table-inline-editing");
    const card = preview(page, "table-inline-editing");
    await card.locator("td", { hasText: "₹4,999" }).dblclick();
    await card.getByRole("textbox").fill("5199");
    await card.getByRole("textbox").press("Tab");
    // Tab keeps the value and opens the next editable cell, the yearly price.
    await expect(card.getByRole("textbox")).toHaveValue("49990");
    await card.getByRole("textbox").press("Escape");
    await card.getByRole("button", { name: "Discard" }).click();
    await expect(card.locator("td", { hasText: "₹4,999" })).toBeVisible();
    await expect(card.locator("td[data-edited]")).toHaveCount(0);
  });
});
