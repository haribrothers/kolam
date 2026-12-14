import { expect, test } from "@playwright/test";
import { example, livePreview, openTables } from "./support/tables-gallery";

const order = [
  "table-basic",
  "table-sorting",
  "table-search",
  "table-facets",
  "table-row-selection",
  "table-row-actions",
  "table-export-csv",
  "table-column-visibility",
  "table-pinned-columns",
  "table-expandable-rows",
  "table-sub-rows",
  "table-grouping",
  "table-inline-editing",
  "table-states",
  "table-cards-on-phones",
  "table-virtual-rows",
];

test.describe("US-DATA-26 Browse table examples on the Tables gallery", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("has the heading, the lead, the docs button and the Tables and Charts tabs", async ({
    page,
  }) => {
    await openTables(page);
    await expect(page.locator("main")).toContainText("Each one is a registry item");
    await expect(page.locator("main")).toContainText("npx kolamui add table-<name>");
    await expect(page.getByRole("link", { name: "Data table docs" })).toHaveAttribute(
      "href",
      "/docs/components/data-table",
    );
    const tabs = page.getByRole("tablist", { name: "Data pages" });
    await expect(tabs.getByRole("tab", { name: "Tables" })).toHaveAttribute("aria-current", "page");
    await expect(tabs.getByRole("tab", { name: "Charts" })).toHaveAttribute("href", "/data/charts");
  });

  test("lists the 16 examples in seven groups, in order, with five marked New", async ({
    page,
  }) => {
    await openTables(page);
    const cards = page.getByTestId("gallery-example");
    await expect(cards).toHaveCount(16);
    expect(await cards.evaluateAll((all) => all.map((card) => card.dataset.example))).toEqual(
      order,
    );
    await expect(page.locator("main section h2")).toHaveText([
      "Basics",
      "Filtering",
      "Selection & actions",
      "Columns",
      "Rows",
      "Editing",
      "States & scale",
    ]);
    await expect(cards.filter({ has: page.locator("h3", { hasText: "New" }) })).toHaveCount(5);
  });

  test("filters by chip and by text, and says when nothing matches", async ({ page }) => {
    await openTables(page);
    const chips = page.getByRole("group", { name: "Table examples" });
    await expect(chips.getByRole("button")).toHaveText([
      "All16",
      "New5",
      "Basics2",
      "Filtering2",
      "Selection & actions3",
      "Columns2",
      "Rows3",
      "Editing1",
      "States & scale3",
    ]);
    await chips.getByRole("button", { name: "New 5" }).click();
    await expect(page.getByTestId("gallery-example")).toHaveCount(5);
    await chips.getByRole("button", { name: "Rows 3" }).click();
    await expect(page.getByTestId("gallery-example")).toHaveCount(3);
    await chips.getByRole("button", { name: "All 16" }).click();

    const filter = page.getByRole("searchbox", { name: "Filter examples" });
    await filter.fill("totals");
    await expect(page.getByTestId("gallery-example")).toHaveCount(1);
    await expect(example(page, "table-grouping")).toBeVisible();
    await filter.fill("no example says this");
    await expect(page.getByText("No examples match")).toBeVisible();
    await page.getByRole("button", { name: "Clear filter" }).click();
    await expect(page.getByTestId("gallery-example")).toHaveCount(16);
  });

  test("keeps a rail of every example on a wide screen and marks the one in view", async ({
    page,
  }) => {
    await openTables(page);
    const rail = page.getByRole("navigation", { name: "Table examples" });
    await expect(rail.getByRole("link")).toHaveCount(16);
    await expect(page.getByRole("combobox", { name: "Jump to" })).toBeHidden();
    await rail.getByRole("link", { name: /Inline editing/ }).click();
    await expect(rail.getByRole("link", { name: /Inline editing/ })).toHaveAttribute(
      "aria-current",
      "location",
    );
    await expect(page).toHaveURL(/#table-inline-editing$/);
    const top = await example(page, "table-inline-editing").evaluate(
      (card) => card.getBoundingClientRect().top,
    );
    expect(top).toBeLessThan(200);
    // The rail stays in view while the page scrolls.
    await expect(rail).toBeInViewport();
  });

  test("opens scrolled to the example an address names", async ({ page }) => {
    await openTables(page, "#table-grouping");
    await expect(example(page, "table-grouping")).toBeInViewport();
  });

  test("shows a card's title, description, props, add command and Preview | Code", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openTables(page);
    const card = example(page, "table-row-selection");
    await expect(card.getByRole("heading", { level: 3 })).toHaveText(
      "Row selection and bulk actions",
    );
    await expect(card.getByRole("list", { name: "Uses" }).getByRole("listitem")).toHaveText([
      "selectColumn()",
      "bulkActions",
    ]);
    await expect(card.getByRole("tab", { name: "Preview" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect((await livePreview(page, "table-row-selection")).getByRole("table")).toBeVisible();

    await card.getByRole("button", { name: "Copy npx kolamui add table-row-selection" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "npx kolamui add table-row-selection",
    );

    await card.getByRole("tab", { name: "Code" }).click();
    const files = card.getByRole("tablist", { name: "Row selection and bulk actions files" });
    await expect(files.getByRole("tab")).toHaveText(["table-row-selection.tsx", "data.ts"]);
    const code = card.getByRole("tabpanel").last();
    // The code is the installed file: its imports point at the project's components.
    await expect(code).toContainText('from "@/components/ui/data-table"');
    await expect(card.locator("[data-slot=example-uses]")).toHaveText(
      "Uses alert-dialog, avatar, button, data-table · adds @tanstack/react-table, @tanstack/react-virtual",
    );
    await files.getByRole("tab", { name: "data.ts" }).click();
    await card.locator("[data-slot=code-block-copy]").click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      "export const customers",
    );
    await card
      .getByRole("button", { name: "Copy code for Row selection and bulk actions" })
      .click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      "export function TableRowSelection",
    );
  });

  for (const width of [390, 768, 1024, 1440]) {
    test(`never scrolls sideways at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openTables(page);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
    });
  }

  test("below 1024 px a Jump to select replaces the rail", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openTables(page);
    await expect(page.getByRole("navigation", { name: "Table examples" })).toBeHidden();
    const jump = page.getByRole("combobox", { name: "Jump to" });
    await expect(jump).toContainText("Jump to: Basic");
    await jump.click();
    await page.getByRole("option", { name: "Jump to: Grouping" }).click();
    await expect(example(page, "table-grouping")).toBeInViewport();
    await expect(page).toHaveURL(/#table-grouping$/);
  });
});
