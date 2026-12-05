import { expect, type Locator, test } from "@playwright/test";

/** The thumb element that holds a slider (Base UI nests the range input inside it). */
const thumbOf = (slider: Locator) =>
  slider.locator("xpath=ancestor-or-self::*[contains(@class,'group/thumb')][1]");
const tooltipOpacity = (slider: Locator) =>
  thumbOf(slider)
    .locator("[aria-hidden=true]")
    .evaluate((el) => getComputedStyle(el).opacity);

async function centre(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not visible");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

for (const primitives of ["base-ui", "radix"]) {
  test.describe(`US-CMP-07 Slider (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/slider?primitives=${primitives}`);
    });

    test("has a 4 px track and an 18 px thumb", async ({ page }) => {
      const volume = page.getByRole("slider", { name: "Volume" });
      const thumb = await thumbOf(volume).boundingBox();
      expect([thumb?.width, thumb?.height]).toEqual([18, 18]);
      const track = await page
        .locator("[data-slot=slider]")
        .first()
        .locator(".bg-track")
        .boundingBox();
      expect(track?.height).toBe(4);
    });

    test("steps with arrows, moves 10 on Page Up, and jumps with Home and End", async ({
      page,
    }) => {
      const volume = page.getByRole("slider", { name: "Volume" });
      await volume.focus();
      await page.keyboard.press("ArrowRight");
      await expect(volume).toHaveAttribute("aria-valuenow", "49");
      await page.keyboard.press("PageUp");
      await expect(volume).toHaveAttribute("aria-valuenow", "59");
      await page.keyboard.press("End");
      await expect(volume).toHaveAttribute("aria-valuenow", "100");
      await page.keyboard.press("Home");
      await expect(volume).toHaveAttribute("aria-valuenow", "0");
    });

    test("shows the value tooltip while a thumb is focused, and hides it otherwise", async ({
      page,
    }) => {
      const volume = page.getByRole("slider", { name: "Volume" });
      expect(await tooltipOpacity(volume)).toBe("0");
      await page.keyboard.press("Tab");
      await expect(volume).toBeFocused();
      await expect(thumbOf(volume).locator("[aria-hidden=true]")).toHaveText("48");
      await expect.poll(() => tooltipOpacity(volume)).toBe("1");
      await page.keyboard.press("ArrowRight");
      await expect(thumbOf(volume).locator("[aria-hidden=true]")).toHaveText("49");
    });

    test("stops a dragged range thumb at the other thumb, with the tooltip showing", async ({
      page,
    }) => {
      const minimum = page.getByRole("slider", { name: "Minimum" });
      const maximum = page.getByRole("slider", { name: "Maximum" });
      await expect(minimum).toHaveAttribute("aria-valuenow", "2000");
      await expect(maximum).toHaveAttribute("aria-valuenow", "8000");
      const start = await centre(thumbOf(minimum));
      const track = await page.locator("[data-slot=slider]").nth(1).boundingBox();
      if (!track) throw new Error("no track");
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(track.x + track.width * 0.5, start.y, { steps: 5 });
      await expect.poll(() => tooltipOpacity(minimum)).toBe("1");
      await page.mouse.move(track.x + track.width - 2, start.y, { steps: 10 });
      await page.mouse.up();
      await expect(minimum).toHaveAttribute("aria-valuenow", "8000");
      await expect(maximum).toHaveAttribute("aria-valuenow", "8000");
    });

    test("names the range thumbs Minimum and Maximum", async ({ page }) => {
      await expect(page.getByRole("slider", { name: "Minimum" })).toBeVisible();
      await expect(page.getByRole("slider", { name: "Maximum" })).toBeVisible();
    });
  });
}
