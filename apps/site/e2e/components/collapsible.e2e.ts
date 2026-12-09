import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-28 Collapsible (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/collapsible?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test('"3 starred repos" sets aria-expanded to match the open state', async ({ page }) => {
      const trigger = page.getByRole("button", { name: "3 starred repos" });
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(page.getByText("kolam/motion")).toBeHidden();
      await trigger.click();
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await expect(page.getByText("kolam/motion")).toBeVisible();
      await expect(page.getByText("Showing starred repos")).toBeVisible();
      await trigger.focus();
      await page.keyboard.press("Enter");
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await page.keyboard.press("Space");
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
    });

    test("an icon-only trigger is named and shows the same state", async ({ page }) => {
      const trigger = page.getByRole("button", { name: "Show advanced" });
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await trigger.click();
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await expect(page.getByText("Cache size, request timeout and retry count.")).toBeVisible();
    });

    test("animates at --duration-base, and only fades with reduced motion", async ({ page }) => {
      // The element that animates: the Base UI panel, or the grid inside the Radix content.
      const content = page
        .locator("[data-slot=collapsible-content]")
        .first()
        .locator(
          "xpath=descendant-or-self::*[@data-slot='collapsible-motion' or (@data-slot='collapsible-content' and not(.//*[@data-slot='collapsible-motion']))]",
        );
      const transition = () =>
        content.evaluate((el) => {
          const s = getComputedStyle(el);
          return `${s.transitionProperty} ${s.transitionDuration}`;
        });
      await page.getByRole("button", { name: "3 starred repos" }).click();
      expect(await transition()).toMatch(/opacity.* 0\.2s/);
      await page.emulateMedia({ reducedMotion: "reduce" });
      expect(await transition()).toBe("opacity 0.12s");
    });
  });
}
