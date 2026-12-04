import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"]) {
  test.describe(`ToggleGroup (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/toggle-group?primitives=${primitives}`);
    });

    test("arrow keys move focus to the next enabled item, skipping the disabled one", async ({
      page,
    }) => {
      const group = page.getByRole("group", { name: "Text alignment" });
      const left = group.getByRole("button", { name: "Align left" });
      const centre = group.getByRole("button", { name: "Align centre" });
      await left.focus();
      await page.keyboard.press("ArrowRight");
      await expect(centre).toBeFocused();
      // "Align right" is disabled, so focus wraps back to the first item.
      await page.keyboard.press("ArrowRight");
      await expect(left).toBeFocused();
      await page.keyboard.press("ArrowLeft");
      await expect(centre).toBeFocused();
    });

    test("single required mode keeps one item on and turns the previous one off", async ({
      page,
    }) => {
      const group = page.getByRole("group", { name: "Text alignment" });
      const left = group.getByRole("button", { name: "Align left" });
      const centre = group.getByRole("button", { name: "Align centre" });
      await left.click();
      await expect(left).toHaveAttribute("aria-pressed", "true");
      await centre.click();
      await expect(centre).toHaveAttribute("aria-pressed", "true");
      await expect(left).toHaveAttribute("aria-pressed", "false");
      await centre.press("Space");
      await expect(centre).toHaveAttribute("aria-pressed", "true");
    });
  });
}
