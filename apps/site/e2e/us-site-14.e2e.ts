import { expect, test } from "@playwright/test";

test.describe("US-SITE-14 404 page", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("answers an unknown URL with status 404", async ({ request }) => {
    for (const path of ["/no-such-page", "/docs/no-such-page", "/legal/no-such-page"]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
  });

  test("says what happened and what to do next", async ({ page }) => {
    await page.goto("/docs/old-page");
    await expect(page.getByText("404", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "This page isn’t here" }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "The link may be old, or the page may have moved. Search the docs or start from the home page.",
      ),
    ).toBeVisible();
    // The site shell appears once.
    await expect(page.getByRole("banner")).toHaveCount(1);
  });

  test("opens the docs search prefilled with the last part of the URL", async ({ page }) => {
    await page.goto("/guides/getting-started-with-kolam");
    await page.getByRole("main").getByRole("button", { name: "Search docs" }).click();
    const dialog = page.getByRole("dialog", { name: "Search docs" });
    await expect(dialog.getByRole("searchbox")).toHaveValue("getting started with kolam");
  });

  test("goes home from Go to home", async ({ page }) => {
    await page.goto("/no-such-page");
    await page.getByRole("link", { name: "Go to home" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("links Installation and Components as popular pages, Blocks waits for phase 4", async ({
    page,
  }) => {
    await page.goto("/no-such-page");
    const popular = page.getByRole("navigation", { name: "Popular" });
    await expect(popular).toContainText("Popular:");
    await expect(popular.getByRole("link")).toHaveText(["Installation", "Components"]);
    await expect(popular.getByRole("link", { name: "Installation" })).toHaveAttribute(
      "href",
      "/docs/installation",
    );
    await expect(popular.getByRole("link", { name: "Blocks" })).toHaveCount(0);
  });

  test("hides the broken-loop drawing from screen readers", async ({ page }) => {
    await page.goto("/no-such-page");
    const art = page.getByRole("main").locator("svg").first();
    await expect(art).toHaveAttribute("aria-hidden", "true");
    await expect(page.getByRole("main").getByRole("img")).toHaveCount(0);
  });
});
