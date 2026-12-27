import { expect, type Page, test } from "@playwright/test";

const open = async (page: Page, query = "") => {
  await page.goto(`/preview/hero-01${query}`);
  await expect(page.locator("main[data-ready]")).toBeVisible();
};

/** The kolam line's drawing: how often it started and ended, and how long it ran for. */
const traces = (page: Page) =>
  page.evaluate(() => (window as unknown as { traces: { type: string; ms: number }[] }).traces);

async function watchTraces(page: Page) {
  await page.addInitScript(() => {
    const seen: { type: string; ms: number }[] = [];
    Object.assign(window, { traces: seen });
    for (const type of ["animationstart", "animationend"]) {
      document.addEventListener(type, (event) => {
        const { animationName, elapsedTime } = event as AnimationEvent;
        if (animationName === "k-trace") seen.push({ type, ms: Math.round(elapsedTime * 1000) });
      });
    }
  });
}

/** How much of the line is still undrawn: its offset, and any part its one dash doesn't cover. */
const undrawn = (page: Page) =>
  page.locator("[data-slot=hero-01-kolam] path").evaluate((path) => {
    const { strokeDashoffset, strokeDasharray, vectorEffect } = getComputedStyle(path);
    // A stroke that doesn't scale measures its dashes on screen, not in the drawing's units.
    if (vectorEffect !== "none") return Number.NaN;
    const offset = Number.parseFloat(strokeDashoffset) || 0;
    if (strokeDasharray === "none") return offset;
    const length = (path as SVGPathElement).getTotalLength();
    return offset + Math.max(0, length - Number.parseFloat(strokeDasharray) - 0.01);
  });

test.describe("US-BLK-15 Centered hero with the kolam dot grid", () => {
  test("traces the line once, over --duration-trace, when the hero comes into view", async ({
    page,
  }) => {
    await watchTraces(page);
    await open(page);
    await expect.poll(async () => (await traces(page)).length).toBe(2);
    expect(await traces(page)).toEqual([
      { type: "animationstart", ms: 0 },
      { type: "animationend", ms: 1200 },
    ]);
    expect(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--duration-trace").trim(),
      ),
    ).toMatch(/^1200ms$|^1\.2s$/);
    expect(await undrawn(page)).toBe(0);
    // Scrolling away and back doesn't draw it again.
    await page.setViewportSize({ width: 1280, height: 320 });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await traces(page)).toHaveLength(2);
  });

  test("traces once when the page's scripts arrive after the line has started", async ({
    page,
  }) => {
    await watchTraces(page);
    await page.route("**/_next/static/**/*.js", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 600));
      await route.continue();
    });
    await open(page);
    await page.waitForLoadState("networkidle");
    await expect.poll(async () => (await traces(page)).length).toBeGreaterThanOrEqual(2);
    expect((await traces(page)).map((event) => event.type)).toEqual([
      "animationstart",
      "animationend",
    ]);
  });

  test("draws the line complete, with no animation, under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await watchTraces(page);
    await open(page);
    const drawing = page.locator("[data-slot=hero-01-kolam]");
    await expect(drawing.locator("path")).toBeVisible();
    expect(await undrawn(page)).toBe(0);
    expect(
      await drawing.evaluate((element) => element.getAnimations({ subtree: true }).length),
    ).toBe(0);
    expect(await traces(page)).toEqual([]);
  });

  test("wraps the customer names to three per row under 640 px", async ({ page }) => {
    const rows = () =>
      page
        .getByRole("list", { name: "Customers" })
        .getByRole("listitem")
        .evaluateAll((items) => {
          const tops = items.map((item) => Math.round(item.getBoundingClientRect().top));
          return [...new Set(tops)].map((top) => tops.filter((other) => other === top).length);
        });
    for (const [width, expected] of [
      [390, [3, 3]],
      [639, [3, 3]],
      [768, [6]],
      [1280, [6]],
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      expect(await rows(), `${width} px`).toEqual(expected);
    }
    const colours = await page.getByRole("list", { name: "Customers" }).evaluate((list) => {
      const probe = document.createElement("span");
      probe.style.color = "var(--muted-foreground)";
      list.append(probe);
      const colour = getComputedStyle(probe).color;
      probe.remove();
      return [getComputedStyle(list).color, colour];
    });
    expect(colours[0]).toBe(colours[1]);
  });

  test("moves the links into a sheet behind Open menu under 768 px", async ({ page }) => {
    const menu = page.getByRole("button", { name: "Open menu" });
    const links = ["Product", "Customers", "Pricing", "Docs", "Sign in", "Get started"];
    await page.setViewportSize({ width: 768, height: 900 });
    await open(page);
    await expect(menu).toBeHidden();
    for (const name of links) await expect(page.getByRole("link", { name })).toBeVisible();

    await page.setViewportSize({ width: 767, height: 900 });
    for (const name of links) await expect(page.getByRole("link", { name })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Menu", exact: true })).toHaveCount(0);
    await menu.focus();
    await page.keyboard.press("Enter");
    const sheet = page.getByRole("dialog", { name: "Lumen" });
    await expect(sheet).toBeVisible();
    for (const name of links) await expect(sheet.getByRole("link", { name })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(menu).toBeFocused();
  });
});
