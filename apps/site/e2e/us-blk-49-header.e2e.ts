import { expect, type Page, test } from "@playwright/test";
import { onPhone, openTemplate } from "./support/template-preview";

const header = (page: Page) => page.getByRole("banner");
const sections = [
  ["Features", "features", "Everything your dashboard needs, nothing it doesn’t"],
  ["Pricing", "pricing", "Simple pricing that grows with you"],
  ["Customers", "customers", "Teams that start from the same numbers"],
] as const;

/** How far a section's top is under the header's lower edge. */
const underHeader = (page: Page, id: string) =>
  page.evaluate((name) => {
    const section = document.getElementById(name)?.getBoundingClientRect().top ?? Number.NaN;
    const edge = document.querySelector("header")?.getBoundingClientRect().bottom ?? Number.NaN;
    return section - edge;
  }, id);

test.describe("US-BLK-49 The landing page's header", () => {
  test("stays at the top over a blurred, see-through ground", async ({ page }) => {
    await openTemplate(page, "landing");
    await page.mouse.wheel(0, 1200);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(400);
    const look = await header(page).evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        top: el.getBoundingClientRect().top,
        ground: style.backgroundColor,
        blur: style.backdropFilter,
      };
    });
    expect(look.top).toBe(0);
    expect(look.blur).toBe("blur(12px)");
    expect(look.ground).toMatch(/0\.9\d*\)$/);
  });

  test("scrolls to each section, clear of the header, and moves the focus", async ({ page }) => {
    await openTemplate(page, "landing");
    for (const [link, id, heading] of sections) {
      await header(page).getByRole("link", { name: link }).click();
      await expect(page.getByRole("heading", { name: heading })).toBeFocused();
      await expect.poll(() => underHeader(page, id)).toBeGreaterThanOrEqual(-1);
      await expect(page.getByRole("heading", { name: heading })).toBeInViewport();
    }
  });

  test("jumps in one step under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openTemplate(page, "landing");
    const steps = await page.evaluate(async () => {
      const seen = new Set<number>();
      const watch = () => seen.add(Math.round(window.scrollY));
      window.addEventListener("scroll", watch);
      document.querySelector<HTMLAnchorElement>('header a[href="#pricing"]')?.click();
      for (let frame = 0; frame < 30; frame++) await new Promise(requestAnimationFrame);
      window.removeEventListener("scroll", watch);
      return [...seen];
    });
    expect(steps).toHaveLength(1);
    expect(steps[0]).toBeGreaterThan(1000);
  });

  test("moves its links into a sheet under 768 px, which goes where they lead", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 900 });
    await openTemplate(page, "landing");
    await expect(page.getByRole("button", { name: "Open menu" })).toBeHidden();
    await page.setViewportSize({ width: 767, height: 900 });
    await expect(header(page).getByRole("link", { name: "Pricing" })).toBeHidden();
    await page.getByRole("button", { name: "Open menu" }).click();
    const sheet = page.getByRole("dialog", { name: "Lumen" });
    await sheet.getByRole("link", { name: "Pricing" }).click();
    await expect(sheet).toHaveCount(0);
    const heading = page.getByRole("heading", { name: "Simple pricing that grows with you" });
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
  });

  test("gives the focus back to Open menu when the sheet closes with Escape", async ({
    browser,
  }) => {
    await onPhone(browser, async (page) => {
      await openTemplate(page, "landing");
      const menu = page.getByRole("button", { name: "Open menu" });
      await menu.click();
      await expect(page.getByRole("dialog", { name: "Lumen" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(menu).toBeFocused();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });
  });

  test("shows Skip to content on the first Tab, which leads past the header", async ({ page }) => {
    await openTemplate(page, "landing");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: /AI insights for every chart/ })).toBeFocused();
  });
});
