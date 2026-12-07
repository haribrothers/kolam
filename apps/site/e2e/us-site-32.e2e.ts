import { expect, test } from "@playwright/test";

// These run against the staging build, which includes internal pages. What a production build
// leaves out is covered by the unit tests of the build check and the page filter.
test.describe("US-SITE-32 Preview badges and unreleased pages", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("includes internal pages, their search entries and llms.txt lines on staging", async ({
    page,
    request,
  }) => {
    const response = await page.goto("/docs/installation");
    expect(response?.status()).toBe(200);
    expect(response?.headers()["x-robots-tag"]).toBe("noindex");
    const llms = await (await request.get("/llms.txt")).text();
    expect(llms).toContain("[Installation](https://staging.kolamui.com/docs/installation.md)");
    const { entries } = await (await request.get("/api/search/entries")).json();
    expect(entries.map((entry: { url: string }) => entry.url)).toContain("/docs/installation");
  });

  test("puts the Preview badge by the title, a label in the sidebar and the banner", async ({
    page,
  }) => {
    await page.goto("/system/docs-states");
    const preview = page.locator("header").filter({ hasText: "Data table" });
    await expect(preview.getByRole("heading", { level: 1 })).toHaveText("Data table");
    await expect(preview.getByText("Preview", { exact: true })).toBeVisible();
    await expect(preview.locator("[data-slot=alert]")).toContainText(
      "This is a preview. Its API may change before it's stable.",
    );
    await expect(page.getByRole("link", { name: "Data table Preview" })).toBeVisible();

    const stable = page.locator("header").filter({ hasText: "Button" });
    await expect(stable.getByText("Preview", { exact: true })).toHaveCount(0);
    await expect(stable.getByText("This is a preview.")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Button", exact: true })).toBeVisible();
  });

  test("marks a preview component's card on the component index, and no other", async ({
    page,
  }) => {
    await page.goto("/system/docs-states");
    const cards = page.getByRole("region", { name: "Component index cards" });
    const card = (name: string) => cards.locator(`[data-testid=component-card][data-name=${name}]`);
    await expect(card("table").getByText("Preview", { exact: true })).toBeVisible();
    await expect(card("badge").getByText("Preview", { exact: true })).toHaveCount(0);
  });

  test("lists internal themes on staging and badges only the preview ones", async ({ page }) => {
    // Every built-in theme is internal today, so staging lists them without a badge.
    await page.goto("/themes");
    await expect(page.getByTestId("theme-card")).toHaveCount(6);
    await expect(page.getByTestId("theme-card").getByText("Preview", { exact: true })).toHaveCount(
      0,
    );
    // A theme at preview carries the badge next to its modes.
    await page.goto("/system/themes-states");
    const card = (id: string) => page.locator(`[data-testid=theme-card][data-theme-id="${id}"]`);
    await expect(card("turmeric").getByText("Preview", { exact: true })).toBeVisible();
    await expect(card("peacock").getByText("Preview", { exact: true })).toHaveCount(0);
  });

  test("serves the changelog the Preview chip links to", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("banner")
      .getByRole("link", { name: /^Preview/ })
      .click();
    await expect(page).toHaveURL(/\/changelog$/);
    await expect(page.getByRole("heading", { level: 1, name: "Changelog" })).toBeVisible();
  });

  test("shows the Preview chip by the logo while Kolam is below 1.0, linking the changelog", async ({
    page,
  }) => {
    for (const path of ["/", "/docs", "/legal/terms", "/themes", "/changelog", "/roadmap"]) {
      await page.goto(path);
      const chip = page.getByRole("banner").getByRole("link", { name: /^Preview/ });
      await expect(chip).toBeVisible();
      await expect(chip).toHaveAttribute("href", "/changelog");
    }
  });
});
