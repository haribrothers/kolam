import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"]) {
  test.describe(`US-CMP-06 Switch (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/switch?primitives=${primitives}`);
    });

    test("is 36 × 20 px at md and 28 × 16 px at sm", async ({ page }) => {
      const box = (name: string) =>
        page.getByRole("switch", { name }).evaluate((el) => {
          const r = el.getBoundingClientRect();
          return [r.width, r.height];
        });
      expect(await box("Airplane mode")).toEqual([36, 20]);
      expect(await box("Compact")).toEqual([28, 16]);
    });

    test("fires at once on Space and shows the focus ring from the keyboard", async ({ page }) => {
      const airplane = page.getByRole("switch", { name: "Airplane mode" });
      await page.keyboard.press("Tab");
      await expect(airplane).toBeFocused();
      expect(await airplane.evaluate((el) => getComputedStyle(el).boxShadow)).toMatch(
        /0px 0px 0px 2px.*0px 0px 0px 4px/,
      );
      await page.keyboard.press("Space");
      await expect(airplane).toHaveAttribute("aria-checked", "true");
    });

    test("a disabled switch is 50 % opacity, keeps its label readable, and Tab skips it", async ({
      page,
    }) => {
      const managed = page.getByRole("switch", { name: "Managed by admin" });
      expect(await managed.evaluate((el) => getComputedStyle(el).opacity)).toBe("0.5");
      await expect(page.getByText("Managed by admin")).toBeVisible();
      const focused: string[] = [];
      for (let i = 0; i < 6; i++) {
        await page.keyboard.press("Tab");
        focused.push(
          await page.evaluate(() => document.activeElement?.getAttribute("aria-labelledby") ?? ""),
        );
      }
      const managedLabel = await managed.getAttribute("aria-labelledby");
      expect(focused).not.toContain(managedLabel);
    });
  });
}
