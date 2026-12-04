import { expect, test } from "@playwright/test";

const value = "npx kolamui add card";

test.describe("CopyButton", () => {
  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/preview/copy-button");
  });

  test("puts the exact value on the clipboard with a click, Enter or Space", async ({ page }) => {
    const block = page.getByTestId("code-block");
    const button = block.getByRole("button", { name: "Copy" });
    const read = () => page.evaluate(() => navigator.clipboard.readText());

    await page.evaluate(() => navigator.clipboard.writeText(""));
    await button.click();
    expect(await read()).toBe(value);

    await page.evaluate(() => navigator.clipboard.writeText(""));
    await block.getByRole("button").focus();
    await page.keyboard.press("Enter");
    await expect.poll(read).toBe(value);

    await page.evaluate(() => navigator.clipboard.writeText(""));
    await page.keyboard.press("Space");
    await expect.poll(read).toBe(value);
  });

  test("shows Copied with a check in the success colour for 2 seconds", async ({ page }) => {
    const block = page.getByTestId("code-block");
    await block.getByRole("button", { name: "Copy" }).click();
    const copied = block.getByRole("button", { name: "Copied" });
    await expect(copied).toBeVisible();
    const colours = await copied.evaluate((el) => {
      const probe = document.createElement("span");
      probe.style.color = "var(--success)";
      document.body.append(probe);
      const success = getComputedStyle(probe).color;
      probe.remove();
      return {
        success,
        check: getComputedStyle(el.querySelector("svg.text-success") as Element).color,
      };
    });
    expect(colours.check).toBe(colours.success);
    await expect(block.getByRole("status")).toHaveText("Copied");
    await page.waitForTimeout(1500);
    await expect(copied).toBeVisible();
    await expect(block.getByRole("button", { name: "Copy" })).toBeVisible({ timeout: 1500 });
  });

  test("is 28 px inline at sm and 32 px at md", async ({ page }) => {
    const height = (index: number) =>
      page
        .locator("[data-slot=copy-button] > button")
        .nth(index)
        .evaluate((el) => el.getBoundingClientRect().height);
    expect(await height(0)).toBe(28);
    expect(await height(1)).toBe(32);
  });

  test("the inline variant never shifts the text it sits beside", async ({ page }) => {
    const block = page.getByTestId("code-block");
    const code = block.locator("code");
    const box = () => code.evaluate((el) => JSON.stringify(el.getBoundingClientRect()));
    const blockBox = () => block.evaluate((el) => JSON.stringify(el.getBoundingClientRect()));
    const [before, blockBefore] = [await box(), await blockBox()];
    await block.getByRole("button", { name: "Copy" }).click();
    await expect(block.getByRole("button", { name: "Copied" })).toBeVisible();
    expect(await box()).toBe(before);
    expect(await blockBox()).toBe(blockBefore);
  });

  test("says it couldn't copy and selects the text when the clipboard rejects", async ({
    page,
  }) => {
    await page.evaluate(() => {
      navigator.clipboard.writeText = () => Promise.reject(new Error("Denied"));
    });
    const block = page.getByTestId("code-block");
    await block.getByRole("button", { name: "Copy" }).click();
    await expect(
      block.getByText("Couldn't copy. The text is selected so you can copy it."),
    ).toBeVisible();
    expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(value);
  });
});
