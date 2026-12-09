import { expect, test } from "@playwright/test";

/** A box-shadow that draws nothing: none, or only transparent zero shadows. */
const noShadow = /^(none|(rgba\(0, 0, 0, 0\) 0px 0px 0px 0px( inset)?(, )?)+)$/;

test.describe("Button", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/button");
  });

  test("is 32, 38 and 44 px tall at sm, md and lg, and square at icon size", async ({ page }) => {
    const height = (name: string) =>
      page
        .getByRole("button", { name, exact: true })
        .evaluate((el) => el.getBoundingClientRect().height);
    expect(await height("Small")).toBe(32);
    expect(await height("Medium")).toBe(38);
    expect(await height("Large")).toBe(44);
    const add = await page
      .getByRole("button", { name: "Add" })
      .evaluate((el) => el.getBoundingClientRect());
    expect(add.width).toBe(add.height);
  });

  test("shows the focus ring on keyboard focus only", async ({ page }) => {
    const button = page.getByRole("button", { name: "Default", exact: true });
    await button.click();
    expect(await button.evaluate((el) => getComputedStyle(el).boxShadow)).toMatch(noShadow);
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    expect(await button.evaluate((el) => getComputedStyle(el).boxShadow)).toMatch(
      /0px 0px 0px 2px.*0px 0px 0px 4px/,
    );
  });

  test("keeps its width and turns busy while loading", async ({ page }) => {
    const save = page.getByRole("button", { name: "Save", exact: true });
    const before = await save.evaluate((el) => el.getBoundingClientRect().width);
    await save.click();
    const saving = page.getByRole("button", { name: "Saving" });
    await expect(saving).toHaveAttribute("aria-busy", "true");
    expect(await saving.evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThanOrEqual(
      before,
    );
  });
});
