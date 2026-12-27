import { expect, type Page, test } from "@playwright/test";

const rect = (page: Page, group: string, option: string) =>
  page
    .getByRole("radiogroup", { name: group })
    .getByRole("radio", { name: option })
    .evaluate((el) => {
      const { x, width, height } = el.getBoundingClientRect();
      return { x, width, height };
    });

const indicator = (page: Page, group: string) =>
  page.getByRole("radiogroup", { name: group }).locator("[data-slot=segmented-control-indicator]");

for (const primitives of ["base-ui", "radix"]) {
  test.describe(`SegmentedControl (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/segmented-control?primitives=${primitives}`);
    });

    test("Right focuses and selects Month, and Tab then leaves the control", async ({ page }) => {
      const range = page.getByRole("radiogroup", { name: "Calendar range" });
      const week = range.getByRole("radio", { name: "Week" });
      const month = range.getByRole("radio", { name: "Month" });
      await week.focus();
      await page.keyboard.press("ArrowRight");
      await expect(month).toBeFocused();
      await expect(month).toHaveAttribute("aria-checked", "true");
      await expect(week).toHaveAttribute("aria-checked", "false");
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("radiogroup", { name: "Layout" }).getByRole("radio").first(),
      ).toBeFocused();
    });

    test("skips the disabled option with the arrow keys", async ({ page }) => {
      const billing = page.getByRole("radiogroup", { name: "Billing period" });
      await billing.getByRole("radio", { name: "Monthly" }).focus();
      await page.keyboard.press("ArrowRight");
      // Radix moves focus a task after the key, so wait for it before the next press.
      await expect(billing.getByRole("radio", { name: "Yearly" })).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await expect(billing.getByRole("radio", { name: "Monthly" })).toBeFocused();
      await expect(billing.getByRole("radio", { name: "Lifetime" })).toHaveAttribute(
        "aria-checked",
        "false",
      );
    });

    test("slides the highlight over --indicator-duration to the selected option", async ({
      page,
    }) => {
      const highlight = indicator(page, "Calendar range");
      // The edges' timing is set as the move starts.
      await page.getByRole("radiogroup", { name: "Calendar range" }).getByText("Month").click();
      const timing = await highlight.evaluate((el) => {
        const style = getComputedStyle(el);
        const seconds = (list: string) => list.split(",").map((part) => Number.parseFloat(part));
        const durations = seconds(style.transitionDuration);
        const delays = seconds(style.transitionDelay);
        // Each edge has its own start and length; the last to land sets how long the move takes.
        const ends = durations.map((duration, index) => duration + (delays[index] ?? 0));
        return { property: style.transitionProperty, end: Math.max(...ends) };
      });
      expect(timing.property).toMatch(/--indicator-start.*--indicator-end/);
      // --indicator-duration defaults to --duration-base.
      expect(timing.end).toBeCloseTo(0.2, 3);
      // Mid-slide the highlight is still on its way; at rest it sits under Month.
      const month = await rect(page, "Calendar range", "Month");
      await expect
        .poll(() => highlight.evaluate((el) => el.getBoundingClientRect().x))
        .toBeCloseTo(month.x, 0);
      // Its edges land one after the other, so the width comes last.
      await expect
        .poll(() => highlight.evaluate((el) => el.getBoundingClientRect().width))
        .toBeCloseTo(month.width, 0);
    });

    test("jumps with reduced motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const highlight = indicator(page, "Calendar range");
      expect(await highlight.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
      await page.getByRole("radiogroup", { name: "Calendar range" }).getByText("Day").click();
      const day = await rect(page, "Calendar range", "Day");
      await page.evaluate(() => new Promise(requestAnimationFrame));
      expect(await highlight.evaluate((el) => el.getBoundingClientRect().x)).toBeCloseTo(day.x, 0);
    });

    test("options are 28 px tall at sm and 32 px at md", async ({ page }) => {
      expect((await rect(page, "Chart period", "6M")).height).toBe(28);
      expect((await rect(page, "Calendar range", "Day")).height).toBe(32);
    });

    test("full width splits the width equally between the options", async ({ page }) => {
      const widths = await Promise.all(
        ["Light", "Dark", "System"].map(
          async (name) => (await rect(page, "Appearance", name)).width,
        ),
      );
      for (const width of widths) expect(width).toBeCloseTo(widths[0] as number, 0);
      const group = await page
        .getByRole("radiogroup", { name: "Appearance" })
        .evaluate((el) => el.getBoundingClientRect().width);
      expect(widths[0] as number).toBeGreaterThan(group / 3 - 4);
    });
  });
}
