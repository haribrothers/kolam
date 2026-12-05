import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-20 Toolbar (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/toolbar?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("Tab enters each toolbar once and the next Tab leaves it", async ({ page }) => {
      const formatting = page.getByRole("toolbar", { name: "Text formatting" });
      const comment = page.getByRole("toolbar", { name: "Comment formatting" });
      await page.keyboard.press("Tab");
      await expect(formatting.getByRole("button", { name: "Bold" })).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(comment.getByRole("button", { name: "Bold" })).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(page.getByRole("button", { name: "Copy" })).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await expect(comment.getByRole("button", { name: "Bold" })).toBeFocused();
    });

    test("arrows move inside, and Home and End go to the ends", async ({ page }) => {
      const toolbar = page.getByRole("toolbar", { name: "Text formatting" });
      await toolbar.getByRole("button", { name: "Bold" }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(toolbar.getByRole("button", { name: "Italic" })).toBeFocused();
      // Radix moves focus a task after the key, so each press waits for the last to land.
      await page.keyboard.press("ArrowRight");
      await expect(toolbar.getByRole("button", { name: "Underline" })).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await expect(toolbar.getByRole("button", { name: "Align left" })).toBeFocused();
      await page.keyboard.press("End");
      await expect(toolbar.getByRole("button", { name: "Bulleted list" })).toBeFocused();
      await page.keyboard.press("Home");
      await expect(toolbar.getByRole("button", { name: "Bold" })).toBeFocused();
      await page.keyboard.press("ArrowLeft");
      await expect(toolbar.getByRole("button", { name: "Bulleted list" })).toBeFocused();
      // Focus comes back to the last item used when Tab re-enters.
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await expect(toolbar.getByRole("button", { name: "Bulleted list" })).toBeFocused();
    });

    test("uses 30 px buttons and toggles with Space", async ({ page }) => {
      const toolbar = page.getByRole("toolbar", { name: "Text formatting" });
      const italic = toolbar.getByRole("button", { name: "Italic" });
      const size = await italic.evaluate((el) => {
        const { width, height } = el.getBoundingClientRect();
        return [width, height];
      });
      expect(size).toEqual([30, 30]);
      await italic.focus();
      await page.keyboard.press("Space");
      await expect(italic).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByText("Last action: Italic on")).toBeVisible();
    });

    test('moves items that don\'t fit into a menu labelled "More" instead of wrapping', async ({
      page,
    }) => {
      const toolbar = page.getByRole("toolbar", { name: "Comment formatting" });
      const more = toolbar.getByRole("button", { name: "More" });
      await expect(more).toBeVisible();
      // One row: as tall as a 30 px button plus the toolbar's padding and border.
      const height = await toolbar.evaluate((el) => el.getBoundingClientRect().height);
      expect(height).toBeLessThan(40);
      const box = await toolbar.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const parent = (el.parentElement as HTMLElement).getBoundingClientRect();
        return { right: r.right, parentRight: parent.right };
      });
      expect(box.right).toBeLessThanOrEqual(box.parentRight + 0.5);
      await expect(toolbar.getByRole("button", { name: "Bulleted list" })).toBeHidden();
      await expect(toolbar.getByRole("button", { name: "Bold" })).toBeVisible();

      // End reaches More, the last item shown.
      await toolbar.getByRole("button", { name: "Bold" }).focus();
      await page.keyboard.press("End");
      await expect(more).toBeFocused();

      await more.click();
      await expect(page.getByRole("menu")).toBeVisible();
      await expect(page.getByRole("menuitemcheckbox", { name: "Align left" })).toHaveAttribute(
        "aria-checked",
        "true",
      );
      await page.getByRole("menuitem", { name: "Bulleted list" }).click();
      await expect(page.getByRole("menu")).toBeHidden();
      await expect(page.getByText("Last action: Bulleted list")).toBeVisible();
    });

    test("shows the hidden items again when there is room", async ({ page }) => {
      const toolbar = page.getByRole("toolbar", { name: "Comment formatting" });
      await expect(toolbar.getByRole("button", { name: "More" })).toBeVisible();
      await page.locator("[data-slot=narrow]").evaluate((el) => {
        (el as HTMLElement).style.width = "480px";
      });
      await expect(toolbar.getByRole("button", { name: "Bulleted list" })).toBeVisible();
      await expect(toolbar.getByRole("button", { name: "More" })).toBeHidden();
    });

    test("lifts the floating toolbar with a shadow", async ({ page }) => {
      const floating = page.getByRole("toolbar", { name: "Selection actions" });
      const shadow = await floating.evaluate((el) => getComputedStyle(el).boxShadow);
      expect(shadow).not.toBe("none");
    });
  });
}
