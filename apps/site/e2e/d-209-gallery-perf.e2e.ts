import { expect, type Locator, type Page, test } from "@playwright/test";
import { example, openTables } from "./support/tables-gallery";

// The data galleries serve each card as a static preview (or a placeholder of its size) and make
// it live only near the window, so the pages stay light and interactive quickly. These checks
// hold on a busy machine: sizes and behaviour, not timings.

/** Half the Tables page's HTML before cards loaded lazily (966 KB). */
const tablesBudget = 483 * 1024;
/** The Charts page's HTML before cards loaded lazily was 536 KB; most of what is left is the cards' own controls. */
const chartsBudget = 360 * 1024;

const tableCards = (page: Page) => page.locator("[data-testid=gallery-example]");
const chartCards = (page: Page) => page.locator("[data-slot=chart-example]");
const isLive = (card: Locator) => card.locator("[data-slot=lazy-preview][data-live]");
const placeholder = (card: Locator) => card.locator("[data-slot=preview-placeholder]");

/** Each card's preview height, by its id. */
const previewHeights = (cards: Locator) =>
  cards.evaluateAll((all) =>
    Object.fromEntries(
      all.map((card) => [
        card.id,
        Math.round(
          card.querySelector("[data-slot=lazy-preview]")?.getBoundingClientRect().height ?? 0,
        ),
      ]),
    ),
  );

/** Scrolls to the foot of the page a screen at a time, so every card nears the window. */
async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(100);
  }
}

test.describe("US-DATA-26 the Tables gallery stays light and interactive (D-209)", () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });

  test("serves HTML within half its earlier size, without the examples' code", async ({
    request,
  }) => {
    const html = await (await request.get("/data/tables")).text();
    expect(Buffer.byteLength(html)).toBeLessThanOrEqual(tablesBudget);
    expect(html).not.toContain("export function TableBasic");
    expect(html).not.toContain("export const customers");
    // The first examples are served rendered; the rest hold a placeholder.
    expect(html.match(/<table/g)?.length ?? 0).toBeGreaterThan(0);
    expect(html.match(/data-slot="preview-placeholder"/g)?.length ?? 0).toBeGreaterThan(0);
  });

  test("makes a card live only as it nears the window", async ({ page }) => {
    await openTables(page);
    await expect(isLive(example(page, "table-basic"))).toBeAttached({ timeout: 20_000 });
    const last = example(page, "table-virtual-rows");
    await expect(isLive(last)).toHaveCount(0);
    await expect(placeholder(last)).toBeAttached();
    await last.scrollIntoViewIfNeeded();
    await expect(isLive(last)).toBeAttached({ timeout: 20_000 });
    await expect(last.getByRole("tabpanel").getByRole("table")).toBeVisible();
  });

  test("makes the card an address names live at once, and not the cards far above it", async ({
    page,
  }) => {
    await openTables(page, "#table-virtual-rows");
    await expect(isLive(example(page, "table-virtual-rows"))).toBeAttached();
    await expect(isLive(example(page, "table-basic"))).toHaveCount(0);
  });

  test("makes a card live when keyboard focus enters it", async ({ page }) => {
    await openTables(page);
    const card = example(page, "table-grouping");
    await expect(isLive(card)).toHaveCount(0);
    // Focus without scrolling, so only the focus can wake it.
    await card
      .getByRole("button", { name: "Copy npx kolamui add table-grouping" })
      .evaluate((button: HTMLElement) => button.focus({ preventScroll: true }));
    await expect(isLive(card)).toBeAttached({ timeout: 20_000 });
  });

  test("loads a card's code when its Code tab first opens", async ({ page }) => {
    await openTables(page, "#table-grouping");
    const card = example(page, "table-grouping");
    const code = page.waitForRequest((request) =>
      request.url().endsWith("/gallery-code/table-grouping.json"),
    );
    await card.getByRole("tab", { name: "Code" }).click();
    await code;
    await expect(card.getByRole("tabpanel").first()).toContainText(
      'from "@/components/ui/data-table"',
    );
  });

  test("holds each table's space with its placeholder, so nothing moves when it loads", async ({
    page,
  }) => {
    await openTables(page);
    const before = await previewHeights(tableCards(page));
    await scrollThrough(page);
    await expect(tableCards(page).locator("[data-slot=lazy-preview][data-live]")).toHaveCount(16, {
      timeout: 30_000,
    });
    const after = await previewHeights(tableCards(page));
    for (const [name, height] of Object.entries(after)) {
      expect.soft(Math.abs(height - (before[name] ?? 0)), name).toBeLessThanOrEqual(8);
    }
  });
});

test.describe("US-DATA-29 the Charts gallery stays light and interactive (D-209)", () => {
  test.use({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });

  test("serves HTML within its budget, without the examples' code", async ({ request }) => {
    const html = await (await request.get("/data/charts")).text();
    expect(Buffer.byteLength(html)).toBeLessThanOrEqual(chartsBudget);
    expect(html).not.toContain("export function ChartAreaDefault");
  });

  test("makes a card live only as it nears the window, and copies code it loads", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/data/charts");
    await page.waitForLoadState("networkidle");
    await expect(isLive(page.locator("#chart-area-default"))).toBeAttached({ timeout: 20_000 });
    const card = page.locator("#chart-stat-progress");
    await expect(isLive(card)).toHaveCount(0);
    await expect(card.getByRole("heading", { level: 3 })).toBeAttached();
    await card.scrollIntoViewIfNeeded();
    await expect(isLive(card)).toBeAttached({ timeout: 20_000 });
    const code = page.waitForRequest((request) =>
      request.url().endsWith("/gallery-code/chart-stat-progress.json"),
    );
    await card.getByRole("button", { name: "Copy code" }).click();
    await code;
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toContain("export function ChartStatProgress");
  });

  test("holds each chart's space with its placeholder on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/data/charts");
    await page.waitForLoadState("networkidle");
    const before = await previewHeights(chartCards(page));
    await scrollThrough(page);
    await expect(chartCards(page).locator("[data-slot=lazy-preview][data-live]")).toHaveCount(31, {
      timeout: 30_000,
    });
    const after = await previewHeights(chartCards(page));
    for (const [name, height] of Object.entries(after)) {
      expect.soft(Math.abs(height - (before[name] ?? 0)), name).toBeLessThanOrEqual(8);
    }
  });
});
