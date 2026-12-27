import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";

// What the gallery should list, counted from the registry the tested build serves.
interface Item {
  name: string;
  kind: string;
  status: string;
  meta?: { category?: string; group?: string; preview?: string };
}
const { items } = JSON.parse(
  await readFile(new URL("../.generated/registry.json", import.meta.url), "utf8"),
) as { items: Item[] };
const blocks = items.filter(
  (item) => item.kind === "block" && item.meta?.preview === `/preview/${item.name}`,
);
const inGroup = (slug: string) => blocks.filter((item) => item.meta?.group === slug).length;

const sidebar = (page: Page) => page.getByRole("navigation", { name: "Blocks" });
const card = (page: Page, slug: string) => page.locator(`[data-category="${slug}"]`);

/** How many columns a grid of cards has. */
const columns = (page: Page) =>
  page
    .locator("[data-category]")
    .evaluateAll(
      (cards) => new Set(cards.map((el) => Math.round(el.getBoundingClientRect().left))).size,
    );

test.describe("US-BLK-01 Browse blocks by category", () => {
  test("has the title, and the lead with its command in mono", async ({ page }) => {
    await page.goto("/blocks");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Blocks");
    const lead = page.getByText(
      "Copy and paste, or install with npx kolamui add. Every block uses your theme tokens.",
    );
    await expect(lead).toBeVisible();
    await expect(lead.locator("code")).toHaveText("npx kolamui add");
    expect(
      await lead.locator("code").evaluate((code) => getComputedStyle(code).fontFamily),
    ).toContain("Geist Mono");
  });

  test("lists every category with its count in the sidebar, and All blocks with the sum", async ({
    page,
  }) => {
    await page.goto("/blocks");
    const browse = sidebar(page).getByRole("group", { name: "Browse" });
    await expect(browse.getByRole("link").first()).toHaveText(`All blocks ${blocks.length}`);
    const counts = await browse
      .getByRole("link")
      .evaluateAll((links) =>
        links.map((link) => Number(/\d+$/.exec(link.textContent ?? "")?.[0])),
      );
    expect(counts.slice(1).reduce((sum, count) => sum + count, 0)).toBe(counts[0]);
    await expect(
      sidebar(page)
        .getByRole("group", { name: "Marketing" })
        .getByRole("link", { name: `Hero sections ${inGroup("hero-sections")}` }),
    ).toHaveAttribute("href", "/blocks/hero-sections");
    await expect(sidebar(page).getByRole("link", { name: / 0$/ })).toHaveCount(0);
  });

  test("shows a card per category with its wireframe, name and number of blocks", async ({
    page,
  }) => {
    await page.goto("/blocks");
    const groups = new Set(blocks.map((item) => item.meta?.group));
    await expect(page.locator("[data-category]")).toHaveCount(groups.size);
    const hero = card(page, "hero-sections");
    await expect(hero.getByRole("heading", { name: "Hero sections" })).toBeVisible();
    await expect(hero).toContainText(`${inGroup("hero-sections")} blocks`);
    // The wireframe is drawn from its file: something of it has a size.
    const drawn = await hero
      .locator("[data-slot=wireframe] use")
      .evaluate((use) => (use as SVGUseElement).getBBox().width);
    expect(drawn).toBeGreaterThan(0);
    await expect(page.getByText(/\b(Free|Pro)\b/)).toHaveCount(0);
  });

  test("opens a category from its card and from the sidebar, which marks it", async ({ page }) => {
    await page.goto("/blocks");
    await card(page, "hero-sections").getByRole("link").click();
    await expect(page).toHaveURL("/blocks/hero-sections");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hero sections");
    await expect(sidebar(page).locator("[aria-current=page]")).toHaveText(/^Hero sections/);
    await sidebar(page)
      .getByRole("link", { name: /^Data tables/ })
      .click();
    await expect(page).toHaveURL("/blocks/data-tables");
    await expect(sidebar(page).locator("[aria-current=page]")).toHaveText(/^Data tables/);
  });

  test("shows one topic's categories from the sidebar", async ({ page }) => {
    await page.goto("/blocks/marketing");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Marketing");
    await expect(sidebar(page).locator("[aria-current=page]")).toHaveText(/^Marketing/);
    await expect(card(page, "hero-sections")).toBeVisible();
    await expect(card(page, "data-tables")).toHaveCount(0);
  });

  test("lists the shop's blocks under eCommerce", async ({ page }) => {
    const shop = blocks.filter((item) => item.meta?.category === "ecommerce");
    await page.goto("/blocks");
    const links = sidebar(page);
    await links
      .getByRole("group", { name: "Browse" })
      .getByRole("link", { name: `eCommerce ${shop.length}` })
      .click();
    await expect(page).toHaveURL("/blocks/ecommerce");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("eCommerce");
    await expect(page.locator("[data-category]")).toHaveCount(
      new Set(shop.map((item) => item.meta?.group)).size,
    );
    await links.getByRole("link", { name: `Storefronts ${inGroup("storefronts")}` }).click();
    await expect(page).toHaveURL("/blocks/storefronts");
    await expect(links.locator("[aria-current=page]")).toHaveText(/^Storefronts/);
  });

  test("turns the sidebar into a Categories select under 1024 px, with 2 columns, then 1", async ({
    page,
  }) => {
    const select = page.getByLabel("Categories");
    await page.setViewportSize({ width: 1024, height: 900 });
    await page.goto("/blocks");
    await expect(sidebar(page)).toBeVisible();
    await expect(select).toBeHidden();
    expect(await columns(page)).toBe(3);

    await page.setViewportSize({ width: 1023, height: 900 });
    await expect(sidebar(page)).toBeHidden();
    await expect(select).toBeVisible();
    expect(await columns(page)).toBe(2);
    const above = async () =>
      ((await select.boundingBox())?.y ?? 0) <
      ((await page.locator("[data-category]").first().boundingBox())?.y ?? 0);
    expect(await above()).toBe(true);

    await page.setViewportSize({ width: 639, height: 900 });
    expect(await columns(page)).toBe(1);
    await page.waitForLoadState("networkidle");
    await select.selectOption({ label: `Hero sections (${inGroup("hero-sections")})` });
    await expect(page).toHaveURL("/blocks/hero-sections");
    await expect(page.getByLabel("Categories")).toHaveValue("/blocks/hero-sections");
  });
});
