import { expect, test } from "@playwright/test";
import { openTable } from "./support/data-blocks";

test.describe("US-DATA-03 Select rows and act on them together", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("starts with Arjun Shah and Ravi Kumar selected and the bar showing", async ({ page }) => {
    const block = await openTable(page);
    await expect(block.getByRole("checkbox", { name: "Select Arjun Shah" })).toBeChecked();
    await expect(block.getByRole("checkbox", { name: "Select all rows" })).toHaveAttribute(
      "aria-checked",
      "mixed",
    );
    await expect(block.getByText("2 of 48 rows selected")).toBeVisible();
    const bar = block.locator("[data-slot=selection-bar]");
    await expect(bar).toContainText("2 customers selected");
    for (const name of ["Export", "Delete", "Clear"]) {
      await expect(bar.getByRole("button", { name, exact: true })).toBeVisible();
    }
    await expect(block.getByRole("checkbox", { name: "Select Meera Iyer" })).toBeVisible();
  });

  test("selects the whole page from the header, and clears it again", async ({ page }) => {
    const block = await openTable(page);
    const all = block.getByRole("checkbox", { name: "Select all rows" });
    await all.click();
    await expect(all).toBeChecked();
    await expect(block.getByText("9 of 48 rows selected")).toBeVisible();
    await all.click();
    await expect(block.getByText("1 of 48 rows selected")).toBeVisible();
    await expect(block.locator("[data-slot=selection-bar]")).toContainText("1 customer selected");
  });

  test("Clear empties the selection and moves focus to the header checkbox", async ({ page }) => {
    const block = await openTable(page);
    await block
      .locator("[data-slot=selection-bar]")
      .getByRole("button", { name: "Clear", exact: true })
      .click();
    await expect(block.locator("[data-slot=selection-bar]")).toHaveCount(0);
    await expect(block.getByRole("checkbox", { name: "Select all rows" })).toBeFocused();
  });

  test("asks before deleting, then removes the rows and says so", async ({ page }) => {
    const block = await openTable(page);
    await block
      .locator("[data-slot=selection-bar]")
      .getByRole("button", { name: "Delete", exact: true })
      .click();
    const dialog = page.getByRole("alertdialog", { name: "Delete 2 customers?" });
    await expect(dialog).toContainText(
      "They’re removed from this table. This sample data isn’t saved anywhere.",
    );
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeVisible();
    await dialog.getByRole("button", { name: "Delete customers" }).click();
    await expect(page.getByText("Deleted 2 customers.")).toBeVisible();
    await expect(block.getByText("0 of 46 rows selected")).toBeVisible();
  });
});
