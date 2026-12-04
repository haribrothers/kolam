import { expect, type Locator, test } from "@playwright/test";

/** Presses the pointer at a fraction of an element's box. */
async function pointAt(locator: Locator, x: number, y: number) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not visible");
  return { x: box.x + box.width * x, y: box.y + box.height * y };
}

test.describe("ColorPicker", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/color-picker");
  });

  test("moves the area handle to the pointer and follows a drag", async ({ page }) => {
    const panel = page.getByRole("group", { name: "Overlay colour" });
    const handle = panel.getByRole("slider", { name: "Saturation and brightness" });
    const area = handle.locator("..");
    const start = await pointAt(area, 0.25, 0.25);
    await page.mouse.click(start.x, start.y);
    await expect(handle).toHaveAttribute("aria-valuetext", "Saturation 25%, brightness 75%");
    await expect(handle).toBeFocused();
    const end = await pointAt(area, 0.75, 0.5);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 5 });
    await page.mouse.up();
    await expect(handle).toHaveAttribute("aria-valuetext", "Saturation 75%, brightness 50%");
    // Dragging past the edge stops at the edge.
    const outside = await pointAt(area, 1.5, -0.5);
    await page.mouse.move(end.x, end.y);
    await page.mouse.down();
    await page.mouse.move(outside.x, outside.y, { steps: 5 });
    await page.mouse.up();
    await expect(handle).toHaveAttribute("aria-valuetext", "Saturation 100%, brightness 100%");
  });

  test("moves the hue and opacity with the pointer", async ({ page }) => {
    const panel = page.getByRole("group", { name: "Overlay colour" });
    const hue = panel.getByRole("slider", { name: "Hue" });
    const huePoint = await pointAt(hue.locator(".."), 0.5, 0.5);
    await page.mouse.click(huePoint.x, huePoint.y);
    await expect(hue).toHaveAttribute("aria-valuenow", "180");
    const opacity = panel.getByRole("slider", { name: "Opacity" });
    const opacityPoint = await pointAt(opacity.locator(".."), 0.25, 0.5);
    await page.mouse.click(opacityPoint.x, opacityPoint.y);
    await expect(opacity).toHaveAttribute("aria-valuenow", "25");
    await expect(panel.getByRole("textbox", { name: "Hex colour" })).toHaveValue(
      /^#[0-9A-F]{6}40$/,
    );
  });

  test("steps the area handle 1% per arrow key and 10% with Shift", async ({ page }) => {
    const handle = page
      .getByRole("group", { name: "Overlay colour" })
      .getByRole("slider", { name: "Saturation and brightness" });
    const area = handle.locator("..");
    const point = await pointAt(area, 0.5, 0.5);
    await page.mouse.click(point.x, point.y);
    await page.keyboard.press("ArrowRight");
    await expect(handle).toHaveAttribute("aria-valuetext", "Saturation 51%, brightness 50%");
    await page.keyboard.press("Shift+ArrowDown");
    await expect(handle).toHaveAttribute("aria-valuetext", "Saturation 51%, brightness 40%");
  });

  test("opens a 240 wide panel from the trigger with the contrast check", async ({ page }) => {
    const trigger = page.getByRole("button", { name: "Accent colour: #E0502A" });
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Accent colour" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("3.9:1 on white. Fine for large text only.")).toBeVisible();
    const panel = dialog.getByRole("group", { name: "Accent colour" });
    // Layout width, unaffected by the opening scale.
    expect(await panel.evaluate((el: HTMLElement) => el.offsetWidth)).toBe(240);
    await dialog.getByRole("button", { name: "#2F6FB0" }).click();
    await expect(dialog.getByText("5.2:1 on white. Fine for all text.")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: "Accent colour: #2F6FB0" })).toBeFocused();
  });
});
