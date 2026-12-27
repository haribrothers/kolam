import { expect, test } from "@playwright/test";
import { gridOf, openBlock } from "./support/block-preview";

test.describe("US-BLK-20 Testimonial cards with a logo row", () => {
  test("stacks the cards and wraps the logos under 1024 px", async ({ page }) => {
    const block = await openBlock(page, "testimonials-01");
    const cards = block.locator("figure");
    const logos = block.getByRole("list", { name: "Customers" }).locator("li");
    expect(await gridOf(cards)).toEqual({ columns: 3, rows: 1 });
    expect((await gridOf(logos)).rows).toBe(1);
    for (const width of [1023, 390]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await gridOf(cards), `${width} px`).toEqual({ columns: 1, rows: 3 });
    }
    expect((await gridOf(logos)).rows).toBeGreaterThan(1);
  });
});
