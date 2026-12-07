import { expect, type Page, test } from "@playwright/test";

// No site has been approved yet, so the showcase itself is empty. The grid is checked on the
// states sheet, which renders the same page with six sample sites.
const sheet = "/system/showcase-states";
const entries = (page: Page) => page.getByTestId("showcase-entry");
const chips = (page: Page) => page.getByRole("group", { name: "Category" }).getByRole("button");

test.describe("US-SITE-27 Browse sites built with Kolam", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows the title, the lead and the category chips", async ({ page }) => {
    await page.goto("/showcase");
    await expect(page.getByRole("heading", { level: 1, name: "Built with Kolam" })).toBeVisible();
    await expect(page.getByRole("main")).toContainText(
      "Products and sites people have made with Kolam UI. Each one is reviewed before it appears here.",
    );
    await expect(chips(page)).toHaveText([
      "All",
      "Marketing",
      "Dashboards",
      "eCommerce",
      "AI apps",
      "Docs",
    ]);
  });

  test("lists nothing that hasn't been reviewed: the showcase starts empty", async ({ page }) => {
    await page.goto("/showcase");
    await expect(entries(page)).toHaveCount(0);
    await expect(page.getByText("No sites here yet.")).toBeVisible();
    await expect(page.getByRole("main")).not.toContainText("Sample");
  });

  test("shows each entry's screenshot, name, category and theme, and an arrow", async ({
    page,
  }) => {
    await page.goto(sheet);
    await expect(entries(page)).toHaveCount(6);
    const metrics = entries(page).filter({ hasText: "Sample metrics" });
    await expect(metrics.getByRole("img", { name: "Screenshot of Sample metrics" })).toBeVisible();
    await expect(metrics).toContainText("Dashboard · Peacock theme");
    await expect(metrics.locator("svg")).toBeVisible();
    await expect(entries(page).filter({ hasText: "Sample assistant" })).toContainText(
      "AI app · Neel theme",
    );
  });

  test("opens a site in a new tab, named with where it opens", async ({ page, context }) => {
    await context.route("https://metrics.example/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "<title>sample</title>" }),
    );
    await page.goto(sheet);
    const link = page.getByRole("link", {
      name: "Sample metrics (opens in a new tab)",
      exact: true,
    });
    await expect(link).toHaveAttribute("href", "https://metrics.example");
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener");
    // The whole card is the link: a click on the screenshot opens the site.
    const [popup] = await Promise.all([
      page.waitForEvent("popup"),
      entries(page)
        .filter({ hasText: "Sample metrics" })
        .click({ position: { x: 60, y: 60 } }),
    ]);
    await popup.waitForLoadState();
    expect(popup.url()).toBe("https://metrics.example/");
    expect(await popup.evaluate(() => window.opener)).toBeNull();
    await popup.close();
  });

  test("filters by category and keeps the choice in the URL", async ({ page }) => {
    await page.goto(sheet);
    await page.getByRole("button", { name: "Marketing", exact: true }).click();
    await expect(page).toHaveURL(/\?category=marketing$/);
    await expect(entries(page).getByRole("link")).toHaveText([
      /^Sample launch page/,
      /^Sample studio site/,
    ]);
    await page.reload();
    await expect(entries(page)).toHaveCount(2);
    await page.getByRole("button", { name: "All", exact: true }).click();
    await expect(entries(page)).toHaveCount(6);
  });

  test("says No sites here yet and offers the form for a chip with no entries", async ({
    page,
  }) => {
    await page.goto("/showcase");
    for (const chip of ["Marketing", "Dashboards", "eCommerce", "AI apps", "Docs"]) {
      await page.getByRole("button", { name: chip, exact: true }).click();
      await expect(page.getByText("No sites here yet.")).toBeVisible();
      await expect(
        page
          .locator("[data-slot=empty-state]")
          .getByRole("link", { name: "Submit your site (opens in a new tab)" }),
      ).toBeVisible();
    }
  });

  test("lazy-loads screenshots with their size set, so the grid doesn't jump", async ({ page }) => {
    await page.goto(sheet);
    const images = entries(page).getByRole("img");
    await expect(images).toHaveCount(6);
    for (const image of await images.all()) {
      await expect(image).toHaveAttribute("loading", "lazy");
      await expect(image).toHaveAttribute("width", "1280");
      await expect(image).toHaveAttribute("height", "800");
    }
    const shapes = await page
      .locator("[data-testid=showcase-entry] [data-slot=aspect-ratio]")
      .evaluateAll((nodes) =>
        nodes.map((node) => {
          const box = node.getBoundingClientRect();
          return Math.round((box.width / box.height) * 100) / 100;
        }),
      );
    expect(shapes).toEqual([1.6, 1.6, 1.6, 1.6, 1.6, 1.6]);
  });

  test("lays the grid out three across, and one on a phone without scrolling sideways", async ({
    page,
  }) => {
    await page.goto(sheet);
    const tops = async () =>
      entries(page).evaluateAll((nodes) =>
        nodes.map((node) => Math.round(node.getBoundingClientRect().top)),
      );
    expect((await tops()).filter((top, _, all) => top === all[0])).toHaveLength(3);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of [sheet, "/showcase"]) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    }
    await page.goto(sheet);
    expect((await tops()).filter((top, _, all) => top === all[0])).toHaveLength(1);
  });

  test("stays out of the header and footer until six sites are approved", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("banner").getByRole("link", { name: "Showcase" })).toHaveCount(0);
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "Showcase" })).toHaveCount(
      0,
    );
  });
});
