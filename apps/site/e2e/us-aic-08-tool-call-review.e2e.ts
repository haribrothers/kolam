import { expect, test } from "@playwright/test";
import { openBlock, place } from "./support/block-preview";

test.describe("US-AIC-08 Review a tool call's input, output and changes", () => {
  test("stands input and output side by side on a wide page, and under each other on a phone", async ({
    page,
  }) => {
    const wide = await openBlock(page, "tool-run-view", { width: 1440 });
    const input = await place(wide.getByRole("region", { name: "Input" }));
    const output = await place(wide.getByRole("region", { name: "Output" }));
    expect(output.y).toBe(input.y);
    expect(output.x).toBeGreaterThanOrEqual(input.right);
    const narrow = await openBlock(page, "tool-run-view", { width: 390 });
    await narrow.getByRole("button", { name: /^Edit 3 files/ }).click();
    const above = await place(narrow.getByRole("region", { name: "Input" }));
    const below = await place(narrow.getByRole("region", { name: "Output" }));
    expect(below.y).toBeGreaterThanOrEqual(above.bottom);
  });

  test("brings a file's lines into view when it is chosen in the list", async ({ page }) => {
    const view = await openBlock(page, "tool-run-view", { width: 1440 });
    await view.getByRole("treeitem", { name: /^lib\/api\.ts/ }).click();
    const lines = view.locator("[data-variant=diff]").nth(2).locator("pre");
    await expect(lines).toBeFocused();
    await expect(lines).toBeInViewport();
  });

  test("reads code left to right inside a right-to-left page", async ({ page }) => {
    const view = await openBlock(page, "tool-run-view", { width: 1440, query: "?dir=rtl" });
    const block = view.getByRole("region", { name: "Input" }).locator("[data-slot=code-block]");
    expect(await block.locator("pre").evaluate((el) => getComputedStyle(el).direction)).toBe("ltr");
    // Copy stays past the end of the line, clear of where the code starts.
    const copy = await place(block.getByRole("button", { name: "Copy code" }));
    const box = await place(block);
    expect(copy.x).toBeGreaterThan(box.x + box.width / 2);
  });
});
