import { expect, test } from "@playwright/test";
import { openBlock, place } from "./support/block-preview";

test.describe("US-BLK-29 Getting-started checklist", () => {
  test("puts the tip beside the checklist, and below it under 1024 px", async ({ page }) => {
    const block = await openBlock(page, "onboarding-02");
    const list = block.locator("[data-part=checklist]");
    const tip = block.locator("[data-part=tip]");
    expect((await place(list)).right).toBeLessThanOrEqual((await place(tip)).x);
    await page.setViewportSize({ width: 1023, height: 900 });
    expect((await place(list)).bottom).toBeLessThanOrEqual((await place(tip)).y);
  });

  test("opens the command palette from Try it in the sandbox, and finishes the steps", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/blocks/onboarding");
    const block = page.locator('[data-block="onboarding-02"]').frameLocator("iframe");
    await expect(block.locator("main[data-ready]")).toBeVisible();
    const tryIt = block.getByRole("button", { name: "Try it" });
    await tryIt.click();
    const palette = block.getByRole("dialog", { name: "Command palette" });
    await expect(palette).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(palette).toBeHidden();
    await expect(tryIt).toBeFocused();
    await block.getByRole("button", { name: "Start building" }).click();
    await block.getByRole("button", { name: "Set up" }).click();
    await expect(block.getByRole("heading", { name: "You’re all set" })).toBeVisible();
  });
});
