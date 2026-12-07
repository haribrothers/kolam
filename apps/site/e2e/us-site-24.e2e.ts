import { expect, type Page, test } from "@playwright/test";

const columns = (page: Page) => page.getByTestId("roadmap-column");

test.describe("US-SITE-24 See what's coming on the roadmap", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("shows the title, the lead and three columns with their counts", async ({ page }) => {
    await page.goto("/roadmap");
    await expect(page.getByRole("heading", { level: 1, name: "Roadmap" })).toBeVisible();
    await expect(page.getByRole("main")).toContainText(
      "What we’re building now and what comes after. Plans change — the changelog is the record of what shipped.",
    );
    await expect(columns(page)).toHaveCount(3);
    for (const [index, name] of ["Now", "Next", "Later"].entries()) {
      const column = columns(page).nth(index);
      const count = await column.getByRole("listitem").count();
      expect(count).toBeGreaterThan(0);
      await expect(column.getByRole("heading", { level: 2 })).toHaveText(
        new RegExp(`^${name}, ${count} items?$`),
      );
    }
    // Side by side on a wide screen.
    const boxes = await Promise.all(
      [0, 1, 2].map((index) => columns(page).nth(index).boundingBox()),
    );
    expect(boxes[0]?.y).toBe(boxes[1]?.y);
    expect(boxes[1]?.y).toBe(boxes[2]?.y);
    expect(boxes[0]?.x ?? 0).toBeLessThan(boxes[1]?.x ?? 0);
    expect(boxes[1]?.x ?? 0).toBeLessThan(boxes[2]?.x ?? 0);
  });

  test("shows each item's title with its area in mono", async ({ page }) => {
    await page.goto("/roadmap");
    const item = columns(page).nth(1).getByRole("listitem").filter({ hasText: "Kolam Studio" });
    await expect(item.locator("[data-slot=item-title]")).toHaveText("Kolam Studio theme editor");
    const area = item.locator("[data-slot=item-description]");
    await expect(area).toHaveText("Studio");
    expect(await area.evaluate((node) => getComputedStyle(node).fontFamily)).toMatch(/mono/i);
  });

  test("opens the Ideas discussions in a new tab from Suggest a feature", async ({ page }) => {
    await page.goto("/roadmap");
    const suggest = page.getByRole("link", { name: "Suggest a feature (opens in a new tab)" });
    await expect(suggest).toHaveAttribute(
      "href",
      "https://github.com/haribrothers/kolam/discussions/categories/ideas",
    );
    await expect(suggest).toHaveAttribute("target", "_blank");
    await expect(suggest).toHaveAttribute("rel", /noopener/);
  });

  test("names no price or plan and nothing Kolam has ruled out", async ({ page }) => {
    await page.goto("/roadmap");
    const main = page.getByRole("main");
    await expect(main).not.toContainText(/\bPro\b|\bTeam\b|\$|pricing/i);
    await expect(main).not.toContainText(/\bVue\b|React Native|VS Code/);
  });

  test("links only to pages that are public", async ({ page, request }) => {
    await page.goto("/roadmap");
    const hrefs = await page
      .getByRole("main")
      .locator("a[href^='/']")
      .evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
    for (const href of hrefs) expect((await request.get(href)).status()).toBe(200);
  });

  test("stacks the columns Now, Next, Later on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/roadmap");
    await expect(columns(page).getByRole("heading", { level: 2 })).toHaveText([
      /^Now/,
      /^Next/,
      /^Later/,
    ]);
    const boxes = await Promise.all(
      [0, 1, 2].map((index) => columns(page).nth(index).boundingBox()),
    );
    expect(boxes[0]?.x).toBe(boxes[1]?.x);
    expect(boxes[1]?.x).toBe(boxes[2]?.x);
    expect((boxes[0]?.y ?? 0) + (boxes[0]?.height ?? 0)).toBeLessThanOrEqual(boxes[1]?.y ?? 0);
    expect((boxes[1]?.y ?? 0) + (boxes[1]?.height ?? 0)).toBeLessThanOrEqual(boxes[2]?.y ?? 0);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("is linked from the footer", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("contentinfo").getByRole("link", { name: "Roadmap" }).click();
    await expect(page).toHaveURL(/\/roadmap$/);
    await expect(page.getByRole("heading", { level: 1, name: "Roadmap" })).toBeVisible();
  });
});
