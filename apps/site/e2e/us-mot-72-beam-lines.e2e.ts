import { expect, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { onStage } from "./support/patches";

test.describe("US-MOT-72 beam-lines: an effect that connects elements", () => {
  test("is on /effects/beam-lines in the Showpieces family, with no Download", async ({ page }) => {
    await openAnimation(page, "/effects/beam-lines");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Beam lines");
    await expect(
      page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("listitem"),
    ).toHaveText(["Effects", "Showpieces"]);
    await expect(page.getByTestId("background-download")).toHaveCount(0);
    // Its looks stay: a line, with its light, between each pair of elements.
    const lines = onStage(page, "beam-lines");
    await expect(lines.locator("[data-beam]")).toHaveCount(4);
    await expect(page.getByText("npx kolamui add beam-lines").first()).toBeAttached();
  });

  test("/backgrounds/beam-lines and its playground redirect there with a 308 that keeps the query", async ({
    request,
  }) => {
    for (const [from, to] of [
      ["/backgrounds/beam-lines", "/effects/beam-lines"],
      ["/backgrounds/beam-lines.md", "/effects/beam-lines.md"],
      ["/backgrounds/beam-lines/playground", "/effects/beam-lines/playground"],
    ] as const) {
      const response = await request.get(`${from}?style=laser&speed=2`, { maxRedirects: 0 });
      expect(response.status(), from).toBe(308);
      const location = new URL(response.headers().location ?? "", "http://site.test");
      expect(location.pathname + location.search, from).toBe(`${to}?style=laser&speed=2`);
      expect((await request.get(to)).status(), to).toBe(200);
    }
  });

  test("an old link opens the effect with its settings", async ({ page }) => {
    await page.goto("/backgrounds/beam-lines/playground?style=laser");
    await expect(page).toHaveURL(/\/effects\/beam-lines\/playground\?style=laser$/);
    await expect(onStage(page, "beam-lines")).toBeVisible();
  });

  test("is listed under Effects and Showpieces, and no longer under Backgrounds", async ({
    page,
    request,
  }) => {
    await page.goto("/effects?family=showpieces");
    await expect(page.locator("[data-slot=library-gallery]")).toHaveAttribute("data-ready", "");
    await expect(page.locator('[data-effect="beam-lines"]')).toBeVisible();
    await page.locator('[data-effect="beam-lines"]').getByRole("link").first().click();
    await expect(page).toHaveURL(/\/effects\/beam-lines$/);
    await page.goto("/backgrounds");
    await expect(page.locator("[data-slot=library-gallery]")).toHaveAttribute("data-ready", "");
    await expect(page.locator('[data-effect="beam-lines"]')).toHaveCount(0);
    for (const path of ["/llms.txt", "/sitemap.xml"]) {
      const text = await (await request.get(path)).text();
      expect(text, path).toContain("/effects/beam-lines");
      expect(text, path).not.toContain("/backgrounds/beam-lines");
    }
  });
});
