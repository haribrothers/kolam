import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { example, livePreview, openTables, preview } from "./support/tables-gallery";

// Axe over the Tables gallery in light and dark, at desktop and phone widths, with a card's Code
// view, a column menu, an open detail panel and a cell editor showing.

const axe = async (page: Page) => (await new AxeBuilder({ page }).analyze()).violations;

for (const scheme of ["light", "dark"] as const) {
  for (const width of [1440, 390]) {
    test.describe(`Tables gallery · ${scheme} · ${width} px`, () => {
      test.use({ viewport: { width, height: 900 }, colorScheme: scheme, reducedMotion: "reduce" });

      test("has no axe violations", async ({ page }) => {
        await openTables(page);
        expect(await axe(page)).toEqual([]);
      });

      test("has no axe violations with a Code view open", async ({ page }) => {
        await openTables(page, "#table-pinned-columns");
        await example(page, "table-pinned-columns").getByRole("tab", { name: "Code" }).click();
        await expect(page.locator("[data-slot=code-block]").first()).toBeVisible();
        expect(await axe(page)).toEqual([]);
      });
    });
  }

  test(`has no axe violations with a column menu, a detail panel and an editor open · ${scheme}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await openTables(page, "#table-expandable-rows");
    await preview(page, "table-expandable-rows")
      .getByRole("button", { name: "Show details for Hannah Becker" })
      .click();
    const editing = await livePreview(page, "table-inline-editing");
    await editing.locator("td", { hasText: "₹1,499" }).dblclick();
    await editing.getByRole("textbox").fill("x");
    await editing.getByRole("textbox").press("Enter");
    await expect(editing.getByText("Enter a number")).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await editing.getByRole("textbox").press("Escape");
    await (await livePreview(page, "table-pinned-columns"))
      .getByRole("button", { name: "Country column menu" })
      .click();
    await expect(page.getByRole("menu")).toBeVisible();
    // The menu renders in a portal outside the page's landmarks, as every popup does.
    const menu = await new AxeBuilder({ page }).disableRules(["region"]).analyze();
    expect(menu.violations).toEqual([]);
  });
}
