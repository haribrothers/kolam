import { expect, type Page, test } from "@playwright/test";

const box = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-08 Select (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/select?primitives=${primitives}`);
    });

    test("is 32, 38 and 44 px tall at sm, md and lg", async ({ page }) => {
      const height = (name: string) =>
        page
          .getByRole("combobox", { name, exact: true })
          .evaluate((el) => el.getBoundingClientRect().height);
      expect(await height("Small")).toBe(32);
      expect(await height("Medium")).toBe(38);
      expect(await height("Large")).toBe(44);
    });

    for (const key of ["Space", "Enter", "ArrowDown"]) {
      test(`opens with ${key} and focuses the selected item`, async ({ page }) => {
        const trigger = page.getByRole("combobox", { name: "Current plan" });
        await trigger.focus();
        await page.keyboard.press(key);
        await expect(page.getByRole("listbox")).toBeVisible();
        await expect(page.getByRole("option", { name: /^Pro/ })).toBeFocused();
      });
    }

    test('jumps to "Team" when "te" is typed in the open popup', async ({ page }) => {
      await page.getByRole("combobox", { name: "Current plan" }).focus();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("option", { name: /^Pro/ })).toBeFocused();
      await page.keyboard.type("te");
      await expect(page.getByRole("option", { name: /^Team/ })).toBeFocused();
    });

    test("closes on Esc and returns focus to the trigger", async ({ page }) => {
      const trigger = page.getByRole("combobox", { name: "Current plan" });
      await trigger.focus();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("listbox")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("listbox")).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test("shows the group label and a check on the selected item", async ({ page }) => {
      await page.getByRole("combobox", { name: "Current plan" }).click();
      const listbox = page.getByRole("listbox");
      await expect(listbox.getByText("Plans", { exact: true })).toBeVisible();
      await expect(page.getByRole("option", { name: /^Pro/ }).locator("svg")).toBeVisible();
      await expect(page.getByRole("option", { name: /^Free/ }).locator("svg")).toHaveCount(0);
    });

    test("opens below the trigger, at least as wide as it", async ({ page }) => {
      const trigger = page.getByRole("combobox", { name: "Plan", exact: true });
      // Measured first: an open modal popup hides the rest of the page from the accessibility tree.
      const anchor = await trigger.evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
      await trigger.click();
      await expect(page.getByRole("listbox")).toBeVisible();
      const popup = await box(page, "[data-slot=select-popup]");
      expect(popup.top).toBeGreaterThanOrEqual(anchor.bottom);
      expect(popup.width).toBeGreaterThanOrEqual(anchor.width - 1);
      expect(Math.abs(popup.left - anchor.left)).toBeLessThanOrEqual(1);
    });

    test("shows the field focus halo on keyboard focus", async ({ page }) => {
      const trigger = page.getByRole("combobox", { name: "Plan", exact: true });
      await trigger.focus();
      await expect
        .poll(() => trigger.evaluate((el) => getComputedStyle(el).boxShadow))
        .not.toBe("none");
    });

    test('shows "Pick a plan" when the required select is submitted empty', async ({ page }) => {
      const trigger = page.getByRole("combobox", { name: "Plan for your team" });
      await page.getByRole("button", { name: "Continue" }).click();
      await expect(page.getByText("Pick a plan")).toBeVisible();
      await expect(trigger).toHaveAttribute("aria-invalid", "true");
      await expect(trigger).toBeFocused();
      await trigger.click();
      await page.getByRole("option", { name: /^Team/ }).click();
      await expect(page.getByText("Pick a plan")).toBeHidden();
      await page.getByRole("button", { name: "Continue" }).click();
      await expect(page.getByText("Saved plan: team")).toBeVisible();
    });
  });

  test.describe(`US-CMP-08 Select on a phone (${primitives})`, () => {
    test.use({ viewport: { width: 375, height: 700 }, hasTouch: true });

    test("opens as a bottom drawer under 640 px", async ({ page }) => {
      await page.goto(`/preview/select?primitives=${primitives}`);
      await page.getByRole("combobox", { name: "Current plan" }).click();
      await expect(page.getByRole("listbox")).toBeVisible();
      await expect
        .poll(async () => {
          const popup = await box(page, "[data-slot=select-popup]");
          return [Math.round(popup.left), Math.round(popup.width), Math.round(popup.bottom)];
        })
        .toEqual([0, 375, 700]);
      await page.getByRole("option", { name: /^Team/ }).click();
      await expect(page.getByRole("combobox", { name: "Current plan" })).toHaveText(/Team/);
    });
  });
}
