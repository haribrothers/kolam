import { expect, type Page, test } from "@playwright/test";
import { gridOf } from "./support/block-preview";

const frameOf = (page: Page, name: string) => page.locator(`[data-block="${name}"]`);
const live = (page: Page, name: string) => frameOf(page, name).frameLocator("iframe");

/** The preview pages the page has started to load, in order. */
function watchPreviews(page: Page): string[] {
  const started: string[] = [];
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (request.resourceType() === "document" && pathname.startsWith("/preview/")) {
      started.push(pathname);
    }
  });
  return started;
}

test.describe("US-BLK-05 Show a category page of live block frames", () => {
  test("heads each frame with the id, title, command, copy button and Open", async ({ page }) => {
    await page.goto("/blocks/hero-sections");
    const frame = frameOf(page, "hero-01");
    const id = frame.getByText("hero-01", { exact: true });
    await expect(id).toBeVisible();
    expect(await id.evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Geist Mono");
    await expect(
      frame.getByRole("heading", { name: "Centered hero with kolam dot grid" }),
    ).toBeVisible();
    await expect(frame.getByText("npx kolamui add hero-01")).toBeVisible();
    await expect(
      frame.getByRole("button", { name: "Copy install command for hero-01" }),
    ).toBeVisible();
    await frame.getByRole("link", { name: "Open hero-01" }).click();
    await expect(page).toHaveURL("/blocks/hero-sections/hero-01");
  });

  test("runs each block in a sandbox without an origin, at the frame's width and the site's mode", async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    page.on("pageerror", (error) => problems.push(String(error)));
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/blocks/hero-sections");
    const iframe = frameOf(page, "hero-01").locator("iframe");
    await expect(iframe).toHaveAttribute("sandbox", "allow-scripts");
    await expect(iframe).toHaveAttribute("loading", "lazy");
    const main = live(page, "hero-01").getByRole("main");
    await expect(main).toHaveAttribute("data-mode", "light");
    expect(await main.evaluate(() => window.origin)).toBe("null");
    // The block fills the frame, which is as tall as the block, so nothing scrolls inside it.
    await expect
      .poll(() =>
        main.evaluate((el) => Math.abs(el.getBoundingClientRect().height - window.innerHeight)),
      )
      .toBeLessThanOrEqual(1);
    const outer = await iframe.boundingBox();
    expect(await main.evaluate(() => document.documentElement.clientWidth)).toBe(
      Math.round(outer?.width ?? 0),
    );
    // The site's own fonts reach the sandbox.
    expect(
      await main.evaluate(async () => {
        await document.fonts.ready;
        return [...document.fonts].some((font) => font.status === "loaded");
      }),
    ).toBe(true);

    await page.getByRole("button", { name: "Dark mode" }).click();
    await expect(main).toHaveAttribute("data-mode", "dark");
    expect(problems).toEqual([]);
  });

  test("shows the data blocks working in the sandbox", async ({ page }) => {
    await page.goto("/blocks/data-tables");
    const table = live(page, "data-table-01");
    await expect(table.locator("main[data-ready]")).toBeVisible();
    await table.getByRole("textbox", { name: "Filter customers" }).fill("Hannah");
    await expect(table.locator("tbody tr")).toHaveCount(1);
    await page.goto("/blocks/charts");
    await expect(live(page, "charts-01").locator("[data-slot=charts-01]")).toBeVisible();
  });

  test("hides the command in a frame under 560 px, with the id and title on a line each", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/blocks/hero-sections");
    const frame = frameOf(page, "hero-01");
    expect((await frame.boundingBox())?.width).toBeLessThan(560);
    const command = await frame.locator("[data-slot=install-command]").boundingBox();
    expect(command?.width).toBeLessThanOrEqual(1);
    await expect(
      frame.getByRole("button", { name: "Copy install command for hero-01" }),
    ).toBeVisible();
    const id = await frame.getByText("hero-01", { exact: true }).boundingBox();
    const title = await frame.getByRole("heading").boundingBox();
    expect(title?.y).toBeGreaterThanOrEqual((id?.y ?? 0) + (id?.height ?? 0));
    expect(title?.height).toBeLessThan(30);
    const overflow = await frame.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

    await page.setViewportSize({ width: 1440, height: 900 });
    expect(
      (await frame.locator("[data-slot=install-command]").boundingBox())?.width,
    ).toBeGreaterThan(100);
  });

  test("loads a preview only within 600 px of the viewport", async ({ page }) => {
    // A short window, so the second frame starts well below it.
    await page.setViewportSize({ width: 1440, height: 300 });
    const started = watchPreviews(page);
    await page.route("**/preview/hero-01*", (route) => route.abort());
    await page.addInitScript(() => {
      // Pushes the frames apart before anything is measured.
      const sheet = new CSSStyleSheet();
      sheet.replaceSync("[data-block=hero-02]{margin-top:2000px}");
      document.adoptedStyleSheets = [sheet];
    });
    await page.goto("/blocks/hero-sections");
    const second = frameOf(page, "hero-02").locator("[data-slot=block-preview]");
    const distance = () =>
      second.evaluate((el) => el.getBoundingClientRect().top - window.innerHeight);
    await expect.poll(() => started).toContain("/preview/hero-01");
    const far = await distance();
    expect(far).toBeGreaterThan(700);
    await page.evaluate((by) => window.scrollBy(0, by), far - 700);
    await page.waitForTimeout(500);
    expect(started).not.toContain("/preview/hero-02");
    await page.evaluate(() => window.scrollBy(0, 150));
    await expect.poll(() => started).toContain("/preview/hero-02");
  });

  test("gives a frame its block's height before it scrolls into view", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/blocks/hero-sections");
    const second = frameOf(page, "hero-02").locator("[data-slot=block-preview]");
    await expect(second).toHaveAttribute("data-sized", "");
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    expect((await second.boundingBox())?.y).toBeGreaterThan(900);
    const reserved = (await second.boundingBox())?.height;
    await second.scrollIntoViewIfNeeded();
    const main = live(page, "hero-02").getByRole("main");
    await expect(main).toBeVisible();
    expect(await main.evaluate((el) => Math.ceil(el.getBoundingClientRect().height))).toBe(
      reserved,
    );
  });

  test("starts at most six previews before the first scroll at 1440 × 900 (NFR-PERF-10)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const started = watchPreviews(page);
    for (const path of [
      "/blocks/hero-sections",
      "/blocks/features",
      "/blocks/pricing",
      "/blocks/cta-faq-footers",
      "/blocks/authentication",
      "/blocks/onboarding",
      "/blocks/dashboard-shells",
      "/blocks/empty-error-states",
      "/blocks/data-tables",
      "/blocks/charts",
    ]) {
      started.length = 0;
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(started.length, path).toBeGreaterThan(0);
      expect(started.length, path).toBeLessThanOrEqual(6);
    }
  });

  test("shows the sign-in forms two to a row, and in one column under 1024 px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/blocks/authentication");
    const frames = page.locator("[data-block]");
    await expect(frames).toHaveCount(4);
    expect(await gridOf(frames)).toEqual({ columns: 2, rows: 2 });
    for (const width of [1024, 1023, 390]) {
      await page.setViewportSize({ width, height: 900 });
      expect((await gridOf(frames)).columns, `${width} px`).toBe(width < 1024 ? 1 : 2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  });

  test("shows the empty and error states three to a row at one height, and in one column under 1024 px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/blocks/empty-error-states");
    const frames = page.locator("[data-block]");
    await expect(frames).toHaveCount(5);
    expect(await gridOf(frames)).toEqual({ columns: 3, rows: 2 });
    for (const frame of await frames.all()) {
      await frame.scrollIntoViewIfNeeded();
      // Each is a page of its own, which takes a slow machine a while to load.
      await expect(frame.locator("[data-slot=block-preview]")).toHaveAttribute("data-sized", "", {
        timeout: 30_000,
      });
    }
    const heights = await frames.evaluateAll((all) => [
      ...new Set(all.map((el) => Math.round(el.getBoundingClientRect().height))),
    ]);
    expect(heights).toHaveLength(1);
    for (const width of [1024, 1023, 390]) {
      await page.setViewportSize({ width, height: 900 });
      expect((await gridOf(frames)).columns, `${width} px`).toBe(width < 1024 ? 1 : 3);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  });

  test("says so when a preview doesn't load", async ({ page }) => {
    await page.route("**/preview/hero-01*", (route) => route.abort());
    await page.goto("/blocks/hero-sections");
    await expect(frameOf(page, "hero-01").getByRole("alert")).toHaveText(
      "Preview didn’t load. Reload the page to try again.",
      { timeout: 15_000 },
    );
    await expect(frameOf(page, "hero-01").locator("iframe")).toBeHidden();
    await expect(live(page, "hero-02").getByRole("main")).toBeVisible();
    await expect(frameOf(page, "hero-02").getByRole("alert")).toHaveCount(0);
  });
});
