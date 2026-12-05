import { expect, type Locator, test } from "@playwright/test";

const rect = (locator: Locator) =>
  locator.evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-14 Popover (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/popover?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    for (const key of ["Enter", "Space"]) {
      test(`opens next to the focused trigger with ${key}`, async ({ page }) => {
        const trigger = page.getByRole("button", { name: "Share" });
        await trigger.focus();
        await page.keyboard.press(key);
        const panel = page.getByRole("dialog", { name: "Share" });
        await expect(panel).toBeVisible();
        await expect(trigger).toHaveAttribute("aria-expanded", "true");
        const anchor = await rect(trigger);
        const arrow = panel.locator("[data-slot=popover-arrow]");
        await expect(arrow).toBeVisible();
        await expect
          .poll(async () => {
            const box = await rect(panel);
            const tip = await rect(arrow);
            // Below the trigger, with room for the arrow, which points at the trigger's middle.
            return [
              Math.round(box.top - anchor.bottom) === 8,
              Math.abs(tip.left + tip.width / 2 - (anchor.left + anchor.width / 2)) <= 2,
            ];
          })
          .toEqual([true, true]);
        const width = (await rect(panel)).width;
        expect(width).toBeGreaterThanOrEqual(200);
        expect(width).toBeLessThanOrEqual(360);
      });
    }

    test("closes on Esc and returns focus to the trigger", async ({ page }) => {
      const trigger = page.getByRole("button", { name: "Share" });
      await trigger.focus();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("dialog", { name: "Share" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test("lets Tab leave it", async ({ page }) => {
      const trigger = page.getByRole("button", { name: "Pin" });
      await trigger.focus();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("dialog", { name: "Pinned" })).toBeVisible();
      await page.keyboard.press("Tab");
      // Focus moves on to the control after the trigger, and the popover closes.
      await expect(page.getByRole("button", { name: "Notifications" })).toBeFocused();
      await expect(page.getByRole("dialog", { name: "Pinned" })).toBeHidden();
    });

    test("opens above when asked", async ({ page }) => {
      const trigger = page.getByRole("button", { name: "Pin" });
      await trigger.click();
      const panel = page.getByRole("dialog", { name: "Pinned" });
      await expect(panel).toBeVisible();
      const anchor = await rect(trigger);
      await expect.poll(async () => (await rect(panel)).bottom <= anchor.top).toBe(true);
    });

    test("flips above the trigger near the bottom of the screen", async ({ page }) => {
      const trigger = page.getByRole("button", { name: "Notifications" });
      // A screen that ends just below the trigger.
      const { bottom } = await rect(trigger);
      await page.setViewportSize({ width: 1280, height: Math.ceil(bottom) + 8 });
      const anchor = await rect(trigger);
      await trigger.click();
      const panel = page.getByRole("dialog", { name: "Notifications" });
      await expect(panel).toBeVisible();
      await expect(panel).toHaveAttribute("data-side", "top");
      await expect.poll(async () => (await rect(panel)).bottom <= anchor.top).toBe(true);
    });
  });
}
