import { expect, type Page, test } from "@playwright/test";

/**
 * Records, in page time, when the pointer or focus reaches and leaves the "@asha" link and when
 * the card starts to show and to close, so the delays are measured without test-runner lag.
 */
function record(page: Page) {
  return page.evaluate(() => {
    const times: Record<string, number> = {};
    (window as unknown as { times: Record<string, number> }).times = times;
    const link = [...document.querySelectorAll("a")].find((a) => a.textContent === "@asha");
    const now = () => performance.now();
    link?.addEventListener("pointerenter", () => {
      times.enter = now();
    });
    link?.addEventListener("pointerleave", () => {
      times.leave = now();
    });
    link?.addEventListener("focus", () => {
      times.enter = now();
    });
    link?.addEventListener("blur", () => {
      times.leave = now();
    });
    const check = () => {
      const card = document.querySelector("[data-slot=hover-card-content]");
      const open =
        card !== null &&
        !card.hasAttribute("data-ending-style") &&
        !card.hasAttribute("data-closed") &&
        card.getAttribute("data-state") !== "closed";
      if (open && times.shown === undefined) times.shown = now();
      if (!open && times.shown !== undefined && times.hidden === undefined) times.hidden = now();
    };
    new MutationObserver(check).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
    });
  });
}

/** The recorded times; each is missing until its moment has happened. */
type Times = { enter: number; leave: number; shown: number; hidden: number };

const times = (page: Page) => page.evaluate(() => (window as unknown as { times: Times }).times);

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-14 Hover card (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/hover-card?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      await record(page);
    });

    test('opens 600 ms after "@asha" is hovered and closes 300 ms after the pointer leaves', async ({
      page,
    }) => {
      const link = page.getByRole("link", { name: "@asha" });
      const box = (await link.boundingBox()) as { x: number; y: number; width: number };
      await page.mouse.move(box.x + box.width / 2, box.y + 4);
      await expect(page.getByText("Asha Kumar")).toBeVisible();
      await page.mouse.move(box.x + box.width / 2, box.y - 80);
      await expect.poll(async () => (await times(page)).hidden).toBeDefined();
      const t = await times(page);
      expect(t.shown - t.enter).toBeGreaterThanOrEqual(590);
      expect(t.shown - t.enter).toBeLessThan(900);
      expect(t.hidden - t.leave).toBeGreaterThanOrEqual(290);
      expect(t.hidden - t.leave).toBeLessThan(600);
    });

    test("opens 600 ms after focus and closes 300 ms after focus leaves", async ({ page }) => {
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: "@asha" })).toBeFocused();
      await expect(page.getByText("Asha Kumar")).toBeVisible();
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: "See all activity" })).toBeFocused();
      await expect.poll(async () => (await times(page)).hidden).toBeDefined();
      const t = await times(page);
      expect(t.shown - t.enter).toBeGreaterThanOrEqual(590);
      expect(t.shown - t.enter).toBeLessThan(900);
      expect(t.hidden - t.leave).toBeGreaterThanOrEqual(290);
      expect(t.hidden - t.leave).toBeLessThan(600);
    });

    test("is 280 px wide, below the link, and Esc closes it", async ({ page }) => {
      const link = page.getByRole("link", { name: "@asha" });
      await link.focus();
      const card = page.locator("[data-slot=hover-card-content]");
      await expect(card).toBeVisible();
      const anchor = (await link.boundingBox()) as { y: number; height: number };
      const box = (await card.boundingBox()) as { y: number; width: number };
      expect(Math.round(box.width)).toBe(280);
      expect(box.y).toBeGreaterThanOrEqual(anchor.y + anchor.height);
      await page.keyboard.press("Escape");
      await expect(card).toBeHidden();
    });
  });
}
