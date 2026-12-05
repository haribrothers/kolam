import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-16 Pagination (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/pagination?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test('shows "1 2 3 … 10" on page 2 of 10 with page 2 marked current', async ({ page }) => {
      const nav = page.getByRole("navigation", { name: "Pagination", exact: true });
      await expect(nav.getByRole("listitem")).toHaveText(["", "1", "2", "3", "…", "10", ""]);
      await expect(nav.getByRole("button", { name: "2", exact: true })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await expect(nav.locator("[aria-current]")).toHaveCount(1);
    });

    test("moves pages from the keyboard and marks the new current page", async ({ page }) => {
      const nav = page.getByRole("navigation", { name: "Pagination", exact: true });
      await nav.getByRole("button", { name: "3", exact: true }).focus();
      await page.keyboard.press("Enter");
      await expect(nav.getByRole("button", { name: "3", exact: true })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await expect(nav.getByRole("listitem")).toHaveText(["", "1", "2", "3", "4", "…", "10", ""]);
      await nav.getByRole("button", { name: "Next page" }).click();
      await expect(nav.getByRole("button", { name: "4", exact: true })).toHaveAttribute(
        "aria-current",
        "page",
      );
    });

    test('shows "Page 2 of 10" in the compact variant', async ({ page }) => {
      const nav = page.getByRole("navigation", { name: "Pagination, compact" });
      await expect(nav).toContainText("Page 2 of 10");
      await nav.getByRole("button", { name: "Next page" }).click();
      await expect(nav).toContainText("Page 3 of 10");
    });

    test("renders real links from the href builder", async ({ page }) => {
      const nav = page.getByRole("navigation", { name: "Pagination, links" });
      await expect(nav.getByRole("link", { name: "5", exact: true })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await expect(nav.getByRole("link", { name: "6", exact: true })).toHaveAttribute(
        "href",
        "?page=6",
      );
      await nav.getByRole("link", { name: "Next page" }).click();
      await expect(page).toHaveURL(/\?page=6$/);
    });

    test("uses 32 px page buttons", async ({ page }) => {
      const nav = page.getByRole("navigation", { name: "Pagination", exact: true });
      const size = await nav
        .getByRole("button", { name: "3", exact: true })
        .evaluate((el) => [el.getBoundingClientRect().height, el.getBoundingClientRect().width]);
      expect(size).toEqual([32, 32]);
    });
  });

  test.describe(`US-CMP-16 Pagination on touch (${primitives})`, () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

    test("grows page buttons to 44 px", async ({ page }) => {
      await page.goto(`/preview/pagination?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
      const nav = page.getByRole("navigation", { name: "Pagination", exact: true });
      const height = await nav
        .getByRole("button", { name: "3", exact: true })
        .evaluate((el) => el.getBoundingClientRect().height);
      expect(height).toBe(44);
    });
  });
}
