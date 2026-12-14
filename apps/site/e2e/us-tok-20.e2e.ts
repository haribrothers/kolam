import { expect, type Locator, type Page, test } from "@playwright/test";
import { alphaOf, backgroundAlpha, customProperty, openLooksSample } from "./looks-sample";

/** `--chrome-alpha` on an element, as a number of percent. */
async function chromeAlpha(locator: Locator): Promise<number> {
  return Number.parseFloat(await customProperty(locator, "--chrome-alpha"));
}

async function scrollPage(page: Page, y: number) {
  await page.evaluate((top) => window.scrollTo(0, top), y);
}

test.describe("US-TOK-20 glass chrome turns more solid as content scrolls under it", () => {
  test("the header is background at 55% with a 24px blur at the top, and 90% after 160px", async ({
    page,
  }) => {
    const { chrome } = await openLooksSample(page, { look: "glass" });
    await expect.poll(() => chromeAlpha(chrome)).toBe(55);
    await expect.poll(() => backgroundAlpha(chrome)).toBeCloseTo(0.55, 2);
    await expect(chrome).toHaveCSS("backdrop-filter", "blur(24px) saturate(1.8)");
    await expect(chrome).toHaveCSS("animation-timeline", "scroll(root)");

    // Halfway through the range it is halfway between the two values.
    await scrollPage(page, 80);
    await expect.poll(() => chromeAlpha(chrome)).toBeCloseTo(72.5, 0);
    await scrollPage(page, 160);
    await expect.poll(() => chromeAlpha(chrome)).toBeCloseTo(90, 1);
    await expect.poll(() => backgroundAlpha(chrome)).toBeCloseTo(0.9, 2);
    await scrollPage(page, 600);
    await expect.poll(() => chromeAlpha(chrome)).toBeCloseTo(90, 1);
  });

  test("dark mode starts higher, where text needs it to pass", async ({ page }) => {
    const { chrome } = await openLooksSample(page, { look: "glass", mode: "dark" });
    await expect.poll(() => chromeAlpha(chrome)).toBe(58);
    await scrollPage(page, 400);
    await expect.poll(() => chromeAlpha(chrome)).toBeCloseTo(90, 1);
  });

  test("a scroll-driven CSS animation moves --chrome-alpha, not a script", async ({ page }) => {
    const { chrome } = await openLooksSample(page, { look: "glass" });
    const animations = await chrome.evaluate((element) =>
      element.getAnimations().map((animation) => ({
        name: (animation as CSSAnimation).animationName,
        timeline: animation.timeline?.constructor.name,
      })),
    );
    expect(animations).toEqual([{ name: "kolam-chrome-solid", timeline: "ScrollTimeline" }]);
  });

  test("ships a fixed 85% for browsers without scroll-driven animations", async ({ page }) => {
    await openLooksSample(page, { look: "glass" });
    const fallback = await page.evaluate(() =>
      [...document.styleSheets].some((sheet) => {
        try {
          return [...sheet.cssRules].some(
            (rule) =>
              rule instanceof CSSSupportsRule &&
              rule.conditionText.includes("not") &&
              rule.conditionText.includes("animation-timeline") &&
              rule.cssText.includes('[data-look="glass"] [data-chrome]') &&
              rule.cssText.includes("--chrome-alpha: 85%"),
          );
        } catch {
          return false;
        }
      }),
    );
    expect(fallback).toBe(true);
  });

  for (const [name, query] of [
    ["high contrast", { theme: "high-contrast" }],
    ['data-transparency="reduce"', { transparency: "reduce" }],
  ] as const) {
    test(`${name} keeps the header solid while the page scrolls`, async ({ page }) => {
      const { chrome } = await openLooksSample(page, { look: "glass", ...query });
      await expect(chrome).toHaveCSS("backdrop-filter", "none");
      await expect(chrome).toHaveCSS("animation-name", "none");
      for (const y of [0, 80, 400]) {
        await scrollPage(page, y);
        await expect.poll(() => chromeAlpha(chrome)).toBe(100);
        await expect.poll(() => backgroundAlpha(chrome)).toBe(1);
      }
    });
  }

  test("prefers-reduced-transparency keeps the header solid", async ({ page }) => {
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
    });
    const { chrome } = await openLooksSample(page, { look: "glass" });
    await scrollPage(page, 400);
    await expect.poll(() => backgroundAlpha(chrome)).toBe(1);
    await expect(chrome).toHaveCSS("backdrop-filter", "none");
  });

  test("Flat draws the header as solid background with a border line", async ({ page }) => {
    const { chrome } = await openLooksSample(page, { look: "flat" });
    const background = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.background = "var(--background)";
      document.body.append(probe);
      const colour = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return colour;
    });
    await expect(chrome).toHaveCSS("background-color", background);
    await expect(chrome).toHaveCSS("backdrop-filter", "none");
    await expect(chrome).toHaveCSS("border-bottom-width", "1px");
    expect(alphaOf(await chrome.evaluate((el) => getComputedStyle(el).borderBottomColor))).toBe(1);
    await scrollPage(page, 400);
    await expect(chrome).toHaveCSS("background-color", background);
  });

  test("the theming page's header follows its own scroll area with data-chrome=nearest", async ({
    page,
  }) => {
    await page.goto("/docs/theming");
    const top = page.locator("[data-glass-scroll=top]");
    const scrolled = page.locator("[data-glass-scroll=scrolled]");
    const topHeader = top.locator("[data-chrome=nearest]");
    const scrolledHeader = scrolled.locator("[data-chrome=nearest]");
    // scroll(nearest) is the default scroll timeline, which the browser writes as scroll().
    await expect(topHeader).toHaveCSS("animation-timeline", "scroll()");
    await expect.poll(() => chromeAlpha(topHeader)).toBe(55);
    await expect.poll(() => chromeAlpha(scrolledHeader)).toBeCloseTo(90, 1);
    await expect(topHeader).toHaveCSS("backdrop-filter", "blur(24px) saturate(1.8)");
    // Scrolling the page doesn't move it; scrolling its area does.
    await top.scrollIntoViewIfNeeded();
    await expect.poll(() => chromeAlpha(topHeader)).toBe(55);
    await top.evaluate((box) => {
      box.scrollTop = 80;
    });
    await expect.poll(() => chromeAlpha(topHeader)).toBeCloseTo(72.5, 0);
    await expect(page.getByText("At the top · 55%")).toBeVisible();
    await expect(page.getByText("Scrolled 160 px · 90%")).toBeVisible();
  });
});
