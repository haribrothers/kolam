import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-16 Breadcrumb (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/breadcrumb?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test('shows "Home / Docs / Button" with "Button" as the current page', async ({ page }) => {
      const nav = page.getByRole("navigation", { name: "Breadcrumb", exact: true });
      await expect(nav.getByRole("listitem")).toHaveText(["Home", "Docs", "Button"]);
      await expect(nav.getByRole("link")).toHaveText(["Home", "Docs"]);
      const current = nav.getByText("Button");
      await expect(current).toHaveAttribute("aria-current", "page");
      expect(await current.evaluate((el) => el.closest("a"))).toBeNull();
    });

    test("makes each link a Tab stop", async ({ page }) => {
      const nav = page.getByRole("navigation", { name: "Breadcrumb", exact: true });
      await nav.getByRole("link", { name: "Home" }).focus();
      await page.keyboard.press("Tab");
      await expect(nav.getByRole("link", { name: "Docs" })).toBeFocused();
      await page.keyboard.press("Tab");
      // The current page is not a stop; focus moves on to the next breadcrumb.
      await expect(
        page
          .getByRole("navigation", { name: "Breadcrumb, collapsed" })
          .getByRole("link", { name: "Home" }),
      ).toBeFocused();
    });

    test("opens a menu of the hidden levels as links from the ellipsis", async ({ page }) => {
      const nav = page.getByRole("navigation", { name: "Breadcrumb, collapsed" });
      await expect(nav.getByRole("link")).toHaveText(["Home", "Forms"]);
      const ellipsis = nav.getByRole("button", { name: "Show hidden levels" });
      await ellipsis.focus();
      await page.keyboard.press("Enter");
      const menu = page.getByRole("menu");
      await expect(menu).toBeVisible();
      const items = menu.getByRole("menuitem");
      await expect(items).toHaveText(["Docs", "Components"]);
      await expect(items.first()).toBeFocused();
      expect(await items.evaluateAll((els) => els.map((el) => el.getAttribute("href")))).toEqual([
        "#docs",
        "#components",
      ]);
      await page.keyboard.press("ArrowDown");
      await expect(items.nth(1)).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/#components$/);
    });
  });
}
