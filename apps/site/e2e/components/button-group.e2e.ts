import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-01 ButtonGroup (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/button-group?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("an attached group is a named group with square inner corners", async ({ page }) => {
      const group = page.getByRole("group", { name: "Message actions" });
      const radii = await group.getByRole("button").evaluateAll((buttons) =>
        buttons.map((b) => {
          const s = getComputedStyle(b);
          return [s.borderTopLeftRadius, s.borderTopRightRadius];
        }),
      );
      expect(radii[0]?.[1]).toBe("0px");
      expect(radii[1]).toEqual(["0px", "0px"]);
      expect(radii[2]?.[0]).toBe("0px");
      expect(radii[0]?.[0]).not.toBe("0px");
    });

    for (const key of ["Enter", "Space", "ArrowDown"]) {
      test(`the split menu opens with ${key} and focuses its first item`, async ({ page }) => {
        const menuButton = page
          .getByRole("group", { name: "Publish" })
          .getByRole("button", { name: "More publish options" });
        await menuButton.focus();
        await page.keyboard.press(key);
        await expect(page.getByRole("menu")).toBeVisible();
        await expect(page.getByRole("menuitem", { name: "Schedule…" })).toBeFocused();
      });
    }

    test("the split menu runs an action and the menu button keeps the group's shape", async ({
      page,
    }) => {
      const group = page.getByRole("group", { name: "Publish" });
      const menuButton = group.getByRole("button", { name: "More publish options" });
      const corners = await menuButton.evaluate((el) => {
        const s = getComputedStyle(el);
        return [s.borderTopLeftRadius, s.borderTopRightRadius];
      });
      expect(corners[0]).toBe("0px");
      expect(corners[1]).not.toBe("0px");
      await menuButton.focus();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("menuitem", { name: "Schedule…" })).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(page.getByRole("menuitem", { name: "Save as draft" })).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("menu")).toBeHidden();
      await expect(page.getByRole("status")).toHaveText("Saved as draft");
      await expect(menuButton).toBeFocused();
    });
  });
}
