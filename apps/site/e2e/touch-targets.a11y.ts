import { expect, test } from "@playwright/test";
import { componentNames } from "./items";
import { arrived } from "./support/arrived";
import { measureTouchTargets } from "./support/touch-targets";

// On phone layouts and under a coarse pointer every interactive element of every component demo
// is at least 44 × 44 px: the element itself, its label, or a hit area that extends past it.
test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

for (const item of await componentNames()) {
  test(`${item} demo has 44 × 44 px touch targets at 375 px under a coarse pointer`, async ({
    page,
  }) => {
    await page.goto(`/preview/${item}`);
    await expect(page.locator("main[data-ready]")).toBeVisible();
    await arrived(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    const small = await measureTouchTargets(page, item);
    expect(small, small.map((t) => `${t.target}: ${t.width} × ${t.height}`).join("\n")).toEqual([]);
  });
}
