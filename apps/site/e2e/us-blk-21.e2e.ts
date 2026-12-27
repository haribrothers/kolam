import { expect, test } from "@playwright/test";
import { contrastOf, openBlock, place } from "./support/block-preview";

test.describe("US-BLK-21 Dark call-to-action band", () => {
  test("puts the buttons beside the text, over the line art, and stacks under 768 px", async ({
    page,
  }) => {
    const block = await openBlock(page, "cta-01");
    const title = block.getByRole("heading");
    const start = block.getByRole("link", { name: "Start free" });
    const art = block.locator("[data-slot=cta-01-kolam]");
    for (const width of [1280, 768]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(art, `${width} px`).toBeVisible();
      expect((await place(title)).right, `${width} px`).toBeLessThanOrEqual((await place(start)).x);
      for (const name of ["Start free", "Talk to sales"]) {
        // The button is what is drawn on top at its middle, and at its corners.
        const onTop = await block.getByRole("link", { name }).evaluate((el) => {
          const { left, top, width, height } = el.getBoundingClientRect();
          return [0.1, 0.5, 0.9].every((share) =>
            el.contains(document.elementFromPoint(left + width * share, top + height / 2)),
          );
        });
        expect(onTop, `${name} · ${width} px`).toBe(true);
      }
    }
    for (const width of [767, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(art, `${width} px`).toBeHidden();
      expect((await place(start)).y, `${width} px`).toBeGreaterThan((await place(title)).bottom);
    }
  });

  test("keeps its text at 4.5:1 on the band in light and dark", async ({ page }) => {
    for (const mode of ["light", "dark"]) {
      const block = await openBlock(page, "cta-01", { query: `?mode=${mode}` });
      for (const text of [
        "Your first dashboard is ten minutes away",
        "Free for up to 3 dashboards. No credit card.",
        "Start free",
        "Talk to sales",
      ]) {
        expect(
          await contrastOf(block.getByText(text, { exact: true })),
          `${mode} · ${text}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
