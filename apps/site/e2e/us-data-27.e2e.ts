import { expect, type Locator, test } from "@playwright/test";
import { openTables, preview } from "./support/tables-gallery";

const left = (cell: Locator) => cell.evaluate((element) => element.getBoundingClientRect().left);

test.describe("US-DATA-27 Pin columns, expand rows and show sub-rows in the data table", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("keeps the pinned customer and actions in place while the middle scrolls", async ({
    page,
  }) => {
    await openTables(page, "#table-pinned-columns");
    const card = preview(page, "table-pinned-columns");
    const customer = card.getByRole("columnheader", { name: /^Customer/ });
    const country = card.getByRole("columnheader", { name: /^Country/ });
    // Every heading sticks to the top; a pinned one also sticks to its side.
    await expect(customer).toHaveAttribute("style", /position: sticky/);
    await expect(customer).toHaveAttribute("data-pin-edge", "start");
    const before = { customer: await left(customer), country: await left(country) };
    await card
      .locator("[data-slot=table-container]")
      .first()
      .evaluate((scroller) => {
        scroller.scrollLeft = 300;
      });
    await expect.poll(() => left(country)).toBeLessThan(before.country - 100);
    expect(await left(customer)).toBe(before.customer);
    await expect(card.locator("[data-slot=data-table]")).toHaveAttribute(
      "data-scrolled-start",
      "true",
    );
  });

  test("pins and unpins a column from its heading's menu", async ({ page }) => {
    await openTables(page, "#table-pinned-columns");
    const card = preview(page, "table-pinned-columns");
    await card.getByRole("button", { name: "Plan column menu" }).click();
    await page.getByRole("menuitem", { name: "Pin to left" }).click();
    await expect(card.getByText("3 columns pinned")).toBeVisible();
    // Pinned after the customer, so it sticks where the customer ends.
    const plan = card.getByRole("columnheader", { name: /^Plan/ });
    await expect(plan).toHaveAttribute("style", /position: sticky/);
    await expect(plan).toHaveAttribute("data-pin-edge", "start");
    await card.getByRole("button", { name: "Plan column menu" }).click();
    await page.getByRole("menuitem", { name: "Unpin" }).first().click();
    await expect(card.getByText("2 columns pinned")).toBeVisible();
  });

  test("opens a row's detail panel by its button and by the arrow keys", async ({ page }) => {
    await openTables(page, "#table-expandable-rows");
    const card = preview(page, "table-expandable-rows");
    const hannah = card.getByRole("button", { name: "Show details for Hannah Becker" });
    await expect(hannah).toHaveAttribute("aria-expanded", "false");
    await hannah.click();
    await expect(hannah).toHaveAttribute("aria-expanded", "true");
    await expect(card.locator("[data-slot=data-table-detail]")).toHaveCount(2);
    await hannah.press("ArrowLeft");
    await expect(hannah).toHaveAttribute("aria-expanded", "false");
    await hannah.press("ArrowRight");
    await expect(hannah).toHaveAttribute("aria-expanded", "true");
  });

  test("nests teams under organisations, a step further in, with Expand all", async ({ page }) => {
    await openTables(page, "#table-sub-rows");
    const card = preview(page, "table-sub-rows");
    const rows = card.locator("tbody tr");
    const shut = await rows.count();
    await card.getByRole("button", { name: "Expand all" }).click();
    await expect.poll(() => rows.count()).toBeGreaterThan(shut);
    const depths = await rows.evaluateAll((all) => all.map((row) => row.dataset.depth));
    expect(depths).toContain("2");
    await card.getByRole("button", { name: "Collapse all" }).click();
    await expect.poll(() => rows.count()).toBeLessThan(shut);
  });
});
