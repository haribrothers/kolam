import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openTable } from "./support/data-blocks";

test.describe("US-DATA-06 Show loading and error states in the table", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows 8 skeleton rows under the header and disables the toolbar while loading", async ({
    page,
  }) => {
    const block = await openTable(page, "?state=loading");
    await expect(block.getByRole("table")).toHaveAttribute("aria-busy", "true");
    await expect(block.getByRole("columnheader", { name: "Customer" })).toBeVisible();
    await expect(block.locator("tbody tr")).toHaveCount(8);
    await expect(block.getByRole("textbox", { name: "Filter customers" })).toBeDisabled();
    await expect(block.getByRole("button", { name: "Export CSV" })).toBeDisabled();
    await expect(block.getByRole("button", { name: "View" })).toBeDisabled();
  });

  test("holds the skeletons still with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const block = await openTable(page, "?state=loading");
    const skeleton = block.locator("[data-slot=skeleton]").first();
    await expect(skeleton).toBeVisible();
    const running = await skeleton.evaluate(
      (element) =>
        element.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length,
    );
    expect(running).toBe(0);
  });

  test("shows the error with Try again, and the empty state with Add customer", async ({
    page,
  }) => {
    let block = await openTable(page, "?state=error");
    await expect(block.getByText("Couldn’t load customers.")).toBeVisible();
    await expect(block.getByRole("button", { name: "Try again" })).toBeVisible();
    block = await openTable(page, "?state=empty");
    await expect(block.getByText("No customers yet.")).toBeVisible();
    await expect(
      block.locator("tbody").getByRole("button", { name: "Add customer" }),
    ).toBeVisible();
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`has no axe violations in every state, ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      for (const query of ["", "?state=loading", "?state=error", "?state=empty"]) {
        await openTable(page, query);
        const results = await new AxeBuilder({ page }).include("main").analyze();
        expect(results.violations, query || "default").toEqual([]);
      }
    });
  }
});
