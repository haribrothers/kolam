import { expect, test } from "@playwright/test";
import { openBlock, place } from "./support/block-preview";

test.describe("US-BLK-26 One-time code form", () => {
  test("fills every cell from a paste and moves on to Verify", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const block = await openBlock(page, "otp-01", { width: 390 });
    const cells = block.locator("[data-slot=input-otp-slot]");
    const verify = block.getByRole("button", { name: "Verify" });
    await expect(verify).toBeDisabled();
    await page.evaluate(() => navigator.clipboard.writeText("481207"));
    await cells.first().click();
    await page.keyboard.press("ControlOrMeta+v");
    await expect(verify).toBeFocused();
    expect(
      await cells.evaluateAll((inputs) =>
        inputs.map((input) => (input as HTMLInputElement).value).join(""),
      ),
    ).toBe("481207");
    await page.keyboard.press("Enter");
    await expect(page.getByText("That’s the right code.")).toBeVisible();
  });

  test("goes back a cell with Backspace, and shows the error under two groups of three", async ({
    page,
  }) => {
    const block = await openBlock(page, "otp-01", { width: 390 });
    const cells = block.locator("[data-slot=input-otp-slot]");
    const gap = async (index: number) =>
      (await place(cells.nth(index + 1))).x - (await place(cells.nth(index))).right;
    expect(await gap(2)).toBeGreaterThan(await gap(1));
    expect(await gap(3)).toBe(await gap(1));
    await cells.first().click();
    await page.keyboard.type("48");
    await expect(cells.nth(2)).toBeFocused();
    await page.keyboard.press("Backspace");
    await expect(cells.nth(1)).toBeFocused();
    await cells.first().click();
    await page.keyboard.type("481208");
    await block.getByRole("button", { name: "Verify" }).click();
    const error = block.getByText("That code didn’t work. Check the email and try again.");
    await expect(error).toBeVisible();
    expect((await place(error)).y).toBeGreaterThanOrEqual((await place(cells.first())).bottom);
  });
});
