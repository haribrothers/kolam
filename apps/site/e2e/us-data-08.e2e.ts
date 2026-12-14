import { expect, type Locator, type Page, test } from "@playwright/test";
import { openTable } from "./support/data-blocks";

async function openFilters(page: Page, block: Locator) {
  await block.getByRole("button", { name: /^Filters/ }).click();
  const drawer = page.getByRole("dialog", { name: "Filters" });
  await expect(drawer).toBeVisible();
  return drawer;
}

test.describe("US-DATA-08 Filter and sort from a sheet on phones", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("sums up the sort and the count with no filters", async ({ page }) => {
    const block = await openTable(page);
    await expect(block.getByText("Sorted by MRR, highest first · 48 customers")).toBeVisible();
    await expect(block.getByRole("textbox", { name: "Filter customers" })).toBeVisible();
  });

  test("filters from the drawer, with the live count on its button", async ({ page }) => {
    const block = await openTable(page);
    const drawer = await openFilters(page, block);
    const sort = drawer.getByRole("radiogroup", { name: "Sort by" });
    await expect(sort.getByRole("radio")).toHaveCount(3);
    for (const name of ["MRR, highest first", "Name, A to Z", "Last active, most recent first"]) {
      await expect(sort.getByRole("radio", { name })).toBeVisible();
    }
    await expect(sort.getByRole("radio", { name: "MRR, highest first" })).toBeChecked();
    await drawer.getByRole("checkbox", { name: "Active" }).click();
    await expect(drawer.getByRole("button", { name: "Show 24 customers" })).toBeVisible();
    await drawer.getByRole("checkbox", { name: "Trial" }).click();
    await drawer.getByRole("button", { name: "Show 31 customers" }).click();
    await expect(drawer).toBeHidden();
    await expect(block.getByRole("button", { name: "Filters · 2" })).toBeVisible();
    await expect(block.getByText("Sorted by MRR, highest first · 31 customers")).toBeVisible();
    const statuses = await block
      .getByRole("list", { name: "Customers" })
      .getByRole("listitem")
      .evaluateAll((items) => items.map((item) => item.textContent ?? ""));
    for (const text of statuses) expect(text).toMatch(/Active|Trial/);
    expect(statuses.some((text) => /Past due|Cancelled/.test(text))).toBe(false);
  });

  test("closes on Esc without applying, and focus goes back to Filters", async ({ page }) => {
    const block = await openTable(page);
    const drawer = await openFilters(page, block);
    await drawer.getByRole("checkbox", { name: "Active" }).click();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(block.getByRole("button", { name: "Filters" })).toBeFocused();
    await expect(block.getByText("Sorted by MRR, highest first · 48 customers")).toBeVisible();
  });

  test("says Show 0 customers and shows the empty state when nothing matches", async ({ page }) => {
    const block = await openTable(page);
    await block.getByRole("textbox", { name: "Filter customers" }).fill("meera");
    const drawer = await openFilters(page, block);
    await drawer.getByRole("checkbox", { name: "Cancelled" }).click();
    await drawer.getByRole("button", { name: "Show 0 customers" }).click();
    await expect(block.getByText("No customers match these filters.")).toBeVisible();
  });
});
