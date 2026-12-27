import { type Browser, expect, type Page } from "@playwright/test";

/** Opens a template running on the site at one of its own addresses, once it answers to clicks. */
export async function openTemplate(page: Page, id: string, address = "/") {
  await page.goto(`/templates/${id}/preview${address === "/" ? "" : address}`);
  await expect(page.locator("main")).toBeVisible();
  // React has taken over once an element of the page carries its properties.
  await page.waitForFunction(() => {
    const main = document.querySelector("main");
    return main && Object.keys(main).some((key) => key.startsWith("__reactProps"));
  });
}

/** A phone with a touch screen, 390 px wide. */
export async function onPhone(browser: Browser, visit: (page: Page) => Promise<void>) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  await visit(await context.newPage());
  await context.close();
}

/** How far the page is wider than the window. */
export const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
