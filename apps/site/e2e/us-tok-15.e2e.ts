import { expect, test } from "@playwright/test";
import { backgroundAlpha, openLooksSample, pageGround } from "./looks-sample";

test.describe("US-TOK-15 Glass", () => {
  test("overlays are see-through and blurred, with the 2xl radius", async ({ page }) => {
    const sample = await openLooksSample(page, { look: "glass" });
    for (const overlay of [sample.dialog, sample.menu]) {
      await expect(overlay).toHaveCSS("backdrop-filter", "blur(28px) saturate(1.8)");
      await expect(overlay).toHaveCSS("border-top-left-radius", "16px");
      await expect.poll(() => backgroundAlpha(overlay)).toBeCloseTo(0.66, 2);
      await expect(overlay).toHaveCSS("box-shadow", /inset/);
    }
  });

  test("cards are 70% surface with a 20px blur", async ({ page }) => {
    const { card } = await openLooksSample(page, { look: "glass" });
    await expect(card).toHaveCSS("backdrop-filter", "blur(20px) saturate(1.6)");
    await expect(card).toHaveCSS("border-top-left-radius", "16px");
    await expect.poll(() => backgroundAlpha(card)).toBeCloseTo(0.7, 2);
  });

  test("buttons and tabs are pills, and square with radius none", async ({ page }) => {
    const sample = await openLooksSample(page, { look: "glass" });
    for (const pill of [sample.button, sample.outline, sample.pillTabs, sample.pillTab]) {
      await expect(pill).toHaveCSS("border-top-left-radius", "9999px");
    }
    const square = await openLooksSample(page, { look: "glass", radius: "none" });
    for (const element of [square.button, square.card, square.dialog]) {
      await expect(element).toHaveCSS("border-top-left-radius", "0px");
    }
  });

  test("fields and the outline button are see-through", async ({ page }) => {
    const sample = await openLooksSample(page, { look: "glass" });
    for (const [element, alpha] of [
      [sample.select, 0.6],
      [sample.outline, 0.55],
    ] as const) {
      await expect.poll(() => backgroundAlpha(element)).toBeCloseTo(alpha, 2);
    }
  });

  test("the page gets a colourful backdrop drawn from the chart colours", async ({ page }) => {
    await openLooksSample(page, { look: "glass" });
    expect(await pageGround(page)).toContain("radial-gradient");
  });

  test("dark mode raises the opacity where text needs it to pass", async ({ page }) => {
    const sample = await openLooksSample(page, { look: "glass", mode: "dark" });
    await expect.poll(() => backgroundAlpha(sample.outline)).toBeCloseTo(0.6, 2);
    await expect(sample.dialog).toHaveCSS("backdrop-filter", "blur(28px) saturate(1.8)");
  });

  test("ships a solid fallback for browsers without backdrop-filter", async ({ page }) => {
    await openLooksSample(page, { look: "glass" });
    const fallback = await page.evaluate(() =>
      [...document.styleSheets].some((sheet) => {
        try {
          return [...sheet.cssRules].some(
            (rule) =>
              rule instanceof CSSSupportsRule &&
              rule.conditionText.includes("not") &&
              rule.conditionText.includes("backdrop-filter") &&
              rule.cssText.includes('[data-look="glass"]') &&
              rule.cssText.includes("--card-bg: initial"),
          );
        } catch {
          return false;
        }
      }),
    );
    expect(fallback).toBe(true);
  });
});
