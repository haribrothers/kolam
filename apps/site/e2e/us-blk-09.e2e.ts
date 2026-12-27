import { expect, type Page, test } from "@playwright/test";

const url = "/blocks/hero-sections/hero-02";
const panel = (page: Page) => page.getByRole("complementary", { name: "About this block" });
const part = (page: Page, name: string) => panel(page).getByRole("region", { name });

test.describe("US-BLK-09 See what a block uses and related blocks", () => {
  test("shows the summary under About", async ({ page }) => {
    await page.goto(url);
    await expect(part(page, "About")).toContainText(
      "A two-column hero with a product shot. It stacks on phones, and the screenshot drops below the call to action.",
    );
  });

  test("lists the items and packages it uses as mono chips, items leading to their pages", async ({
    page,
    request,
  }) => {
    await page.goto(url);
    const chips = part(page, "Uses").locator("[data-slot=badge]");
    await expect(chips).toHaveText([
      "avatar",
      "badge",
      "button",
      "chart",
      "icon",
      "stat-card",
      "@kolamui/motion",
    ]);
    expect(await chips.first().evaluate((el) => getComputedStyle(el).fontFamily)).toContain(
      "Geist Mono",
    );
    const links = part(page, "Uses").getByRole("listitem").getByRole("link");
    await expect(links).toHaveCount(6);
    for (const link of await links.all()) {
      const href = (await link.getAttribute("href")) ?? "";
      expect((await request.get(href)).status(), href).toBe(200);
    }
    // A helper file has no page, so its chip is plain.
    await page.goto("/blocks/data-tables/data-table-01");
    await expect(part(page, "Uses").getByText("csv", { exact: true })).toBeVisible();
    await expect(part(page, "Uses").getByRole("link", { name: "csv", exact: true })).toHaveCount(0);
  });

  test("lists its details", async ({ page }) => {
    await page.goto(url);
    await expect(part(page, "Details").getByRole("term")).toHaveText([
      "Primitives",
      "Breakpoints",
      "Dark mode",
      "RTL",
      "Updated",
    ]);
    await expect(part(page, "Details").getByRole("definition")).toHaveText([
      "Base UI · Radix",
      "390 · 768 · 1280",
      "Yes",
      "Yes",
      /^[A-Z][a-z]{2} \d{1,2}, \d{4}$/,
    ]);
  });

  test("lists related blocks with their wireframe, id and title, leading to their pages", async ({
    page,
  }) => {
    await page.goto(url);
    const related = part(page, "Related").getByRole("listitem");
    await expect(related).toHaveCount(1);
    await expect(related).toContainText("hero-01");
    await expect(related).toContainText("Centered hero with kolam dot grid");
    await expect
      .poll(() =>
        related
          .locator("[data-slot=wireframe] use")
          .evaluate((use) => (use as SVGUseElement).getBBox().width),
      )
      .toBeGreaterThan(0);
    // It fills its frame rather than shrinking to an icon.
    const wireframe = await related.locator("[data-slot=wireframe]").boundingBox();
    expect(wireframe?.width).toBeGreaterThan(50);
    expect(wireframe?.height).toBeGreaterThan(20);
    await related.getByRole("link").click();
    await expect(page).toHaveURL("/blocks/hero-sections/hero-01");
  });

  test("sits beside the stage from 1280 px and below it under that", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(url);
    const stage = page.locator("[data-slot=block-stage]");
    await expect(stage.locator("[data-slot=block-preview][data-sized]")).toBeVisible();
    const boxes = async () => {
      const [a, b] = [await stage.boundingBox(), await panel(page).boundingBox()];
      if (!a || !b) throw new Error("The page has no stage or panel");
      return { stage: a, panel: b };
    };
    const wide = await boxes();
    expect(wide.panel.x).toBeGreaterThanOrEqual(wide.stage.x + wide.stage.width);
    expect(Math.abs(wide.panel.y - wide.stage.y)).toBeLessThan(20);
    for (const width of [1279, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await expect
        .poll(async () => {
          const at = await boxes();
          return at.panel.y >= at.stage.y + at.stage.height;
        })
        .toBe(true);
    }
  });
});
