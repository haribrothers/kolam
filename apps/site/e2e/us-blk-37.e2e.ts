import { expect, test } from "@playwright/test";
import { openBlock } from "./support/block-preview";

test.describe("US-BLK-37 Error pages", () => {
  test("error-404 opens the search dialog, and stands in the middle of the window", async ({
    page,
  }) => {
    const block = await openBlock(page, "error-404", { width: 390 });
    expect(await block.evaluate((el) => el.getBoundingClientRect().height)).toBe(900);
    const digits = await block
      .getByRole("img", { name: "404" })
      .evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
    expect(digits).toBeGreaterThanOrEqual(40);
    const open = block.getByRole("button", { name: "Search docs" });
    await open.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(open).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });

  test("error-500 selects its ID with a click, copies it, and waits for its retry", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const block = await openBlock(page, "error-500");
    await block.getByText("err_7f2c19a4").click();
    expect(await page.evaluate(() => String(getSelection()))).toBe("err_7f2c19a4");
    await block.getByRole("button", { name: "Copy" }).click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe("err_7f2c19a4");
    const retry = block.getByRole("button", { name: /Try again/ });
    const before = await retry.evaluate((el) => el.getBoundingClientRect().width);
    await retry.click();
    await expect(retry).toHaveAttribute("aria-busy", "true");
    expect(await retry.evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThanOrEqual(
      before,
    );
    await expect(retry).not.toHaveAttribute("aria-busy", "true");
    const colours = await block.locator("[data-slot=status-dot]").evaluate((el) => {
      const own = getComputedStyle(el).backgroundColor;
      (el as HTMLElement).style.background = "var(--warning)";
      return [own, getComputedStyle(el).backgroundColor];
    });
    expect(colours[0]).toBe(colours[1]);
  });
});
