import { expect, test } from "@playwright/test";
import { openTable } from "./support/data-blocks";

test.describe("US-DATA-07 Switch between cards and a table on phones", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("shows cards by default, with the Layout control beside the title", async ({ page }) => {
    const block = await openTable(page);
    await expect(block.getByRole("heading", { name: "Customers" })).toBeVisible();
    const layout = block.getByRole("radiogroup", { name: "Layout" });
    await expect(layout.getByRole("radio")).toHaveText(["Cards", "Table"]);
    await expect(layout.getByRole("radio", { name: "Cards" })).toBeChecked();
    const cards = block.getByRole("list", { name: "Customers" }).getByRole("listitem");
    const meera = cards.first();
    await expect(meera).toContainText("MI");
    await expect(meera).toContainText("Meera Iyer");
    await expect(meera).toContainText("$4,810");
    await expect(meera).toContainText("Active");
    await expect(meera).toContainText("· Business · 64 seats");
    await expect(meera.getByRole("button", { name: "Actions for Meera Iyer" })).toBeVisible();
    // One seat reads in the singular.
    await expect(cards.filter({ hasText: "Tara Joseph" })).toContainText("· Pro · 1 seat");
    await expect(cards.filter({ hasText: "Ravi Kumar" })).toContainText("—");
  });

  test("switches to a compact table with the Customer column pinned", async ({ page }) => {
    const block = await openTable(page);
    await block.getByRole("radio", { name: "Table" }).click();
    const table = block.getByRole("table", { name: "Customers" });
    await expect(table.getByRole("columnheader")).toHaveText([
      "Customer",
      "Status",
      "Plan",
      "MRR",
      "Seats",
    ]);
    await expect(table.getByRole("columnheader", { name: "MRR" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
  });

  test("opens the same row actions from a card", async ({ page }) => {
    const block = await openTable(page);
    await block.getByRole("button", { name: "Actions for Meera Iyer" }).click();
    await expect(page.getByRole("menu").getByRole("menuitem")).toHaveText([
      "Copy email",
      "Edit",
      "Delete",
    ]);
  });

  test("keeps the Add customer button 16 px above the bottom and clear of the last card", async ({
    page,
  }) => {
    const block = await openTable(page);
    const add = block.getByRole("button", { name: "Add customer" });
    const box = await add.boundingBox();
    expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBe(844 - 16);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const last = block.getByRole("list", { name: "Customers" }).getByRole("listitem").last();
    const lastBox = await last.boundingBox();
    const addBox = await add.boundingBox();
    expect((lastBox?.y ?? 0) + (lastBox?.height ?? 0)).toBeLessThanOrEqual(addBox?.y ?? 0);
  });

  test("keeps the picked layout when the phone turns to landscape", async ({ page }) => {
    const block = await openTable(page);
    await block.getByRole("radio", { name: "Table" }).click();
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(block.getByRole("radio", { name: "Table" })).toBeChecked();
  });
});
