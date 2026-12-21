import { expect, test } from "@playwright/test";
import { floatingLabelTests, leave } from "../support/floating-label";

// Autocomplete is Base UI only; with Radix picked, the preview renders the same Base UI file.
for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-09 Autocomplete (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/autocomplete?primitives=${primitives}`);
    });

    test("Esc from the list closes it and keeps the typed text", async ({ page }) => {
      const input = page.getByRole("combobox", { name: "Meeting place" });
      await input.pressSequentially("Mar");
      await expect(page.getByRole("option")).toHaveCount(3);
      await page.keyboard.press("ArrowDown");
      await expect(page.getByRole("option", { name: "Marina Beach, Chennai" })).toHaveAttribute(
        "data-highlighted",
      );
      await page.keyboard.press("Escape");
      await expect(page.getByRole("listbox")).toBeHidden();
      await expect(input).toHaveValue("Mar");
    });

    test('shows a "Searching…" row while async suggestions load', async ({ page }) => {
      const input = page.getByRole("combobox", { name: "Destination" });
      await input.pressSequentially("Ko");
      await expect(page.getByText("Searching…")).toBeVisible();
      await expect(page.getByRole("option", { name: "Kochi, Kerala" })).toBeVisible();
      await expect(page.getByText("Searching…")).toBeHidden();
    });

    test("opens the suggestions under the input, as wide as it", async ({ page }) => {
      const input = page.getByRole("combobox", { name: "Meeting place" });
      await input.pressSequentially("Mar");
      await expect(page.getByRole("listbox")).toBeVisible();
      // Measured once it has finished growing in: it enters 4 px nearer the field and scaled down,
      // and its transition may not have started yet when the list first shows.
      const popupLocator = page.locator("[data-slot=autocomplete-popup]");
      await expect
        .poll(() =>
          popupLocator.evaluate((el) => {
            const style = getComputedStyle(el);
            return (
              !el.hasAttribute("data-starting-style") &&
              el.getAnimations().length === 0 &&
              style.translate === "none" &&
              style.scale === "none"
            );
          }),
        )
        .toBe(true);
      const field = await input.evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
      const popup = await popupLocator.evaluate(
        (el) => el.getBoundingClientRect().toJSON() as DOMRect,
      );
      expect(popup.top).toBeGreaterThanOrEqual(field.bottom);
      expect(Math.abs(popup.width - field.width)).toBeLessThanOrEqual(1);
    });
  });
}

floatingLabelTests({
  item: "autocomplete",
  surface: "[data-slot=autocomplete-input]",
  rise: async (field, page) => {
    await field.locator("input").first().fill("Kochi");
    await page.keyboard.press("Escape");
    await leave(page);
  },
});
