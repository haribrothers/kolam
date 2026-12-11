import { expect, test } from "@playwright/test";
import { bodyRows, names, openTable } from "./support/data-blocks";

test.describe("US-DATA-02 Filter rows by text and by facets", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('keeps only names or emails with "pri" and goes back to page 1', async ({ page }) => {
    const block = await openTable(page);
    const pages = block.getByRole("navigation", { name: "Customer pages" });
    await pages.getByRole("button", { name: "Next page" }).click();
    await block.getByRole("textbox", { name: "Filter customers" }).fill("pri");
    await expect.poll(() => names(block)).toEqual(["Priya Nair", "Supriya Das"]);
    await expect(block.getByText("Page 1 of 1")).toBeVisible();
    // The new total is announced politely.
    await expect(block.locator("p[aria-live=polite]")).toHaveText("2 customers");
  });

  test("narrows to the picked Status values, then to Status and Plan together", async ({
    page,
  }) => {
    const block = await openTable(page);
    await block.getByRole("button", { name: /^Status/ }).click();
    const status = page.getByRole("dialog", { name: "Status" });
    await status.getByRole("checkbox", { name: "Active" }).click();
    await status.getByRole("checkbox", { name: "Trial" }).click();
    await page.keyboard.press("Escape");
    const chip = block.getByRole("button", { name: /^Status/ });
    await expect(chip).toContainText("Active");
    await expect(chip).toContainText("Trial");
    await expect(block.locator("p[aria-live=polite]")).toHaveText("31 customers");
    await expect(block.getByText("Page 1 of 4")).toBeVisible();

    await block.getByRole("button", { name: /^Plan/ }).click();
    await page
      .getByRole("dialog", { name: "Plan" })
      .getByRole("checkbox", { name: "Business" })
      .click();
    await page.keyboard.press("Escape");
    await expect(block.getByRole("button", { name: /^Plan/ })).toContainText("Business");
    await expect.poll(() => names(block)).toEqual(["Meera Iyer", "Priya Nair", "Bhavna Joshi"]);
  });

  test("shows Reset while a filter is on, and Reset clears every filter", async ({ page }) => {
    const block = await openTable(page);
    const search = block.getByRole("textbox", { name: "Filter customers" });
    await search.fill("meera");
    const reset = block.getByRole("button", { name: "Reset" });
    await expect(reset).toBeVisible();
    await reset.click();
    await expect(search).toHaveValue("");
    await expect(reset).toHaveCount(0);
    await expect(bodyRows(block)).toHaveCount(8);
  });

  test("shows the no-results state with Clear filters when nothing matches", async ({ page }) => {
    const block = await openTable(page);
    await block.getByRole("textbox", { name: "Filter customers" }).fill("zzz");
    await expect(block.getByText("No customers match these filters.")).toBeVisible();
    await block.getByRole("button", { name: "Clear filters" }).click();
    await expect(bodyRows(block)).toHaveCount(8);
  });
});
