import { expect, type Locator, type Page, test } from "@playwright/test";

// Today is Saturday 14 November 2026.
const today = new Date(2026, 10, 14, 10);

const rect = (locator: Locator) =>
  locator.evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
const popup = (page: Page) => page.getByRole("dialog", { name: "Choose dates" });
const day = (page: Page, name: string) => popup(page).getByRole("button", { name });
const summary = (page: Page) => popup(page).locator("[data-slot=date-range-picker-summary]");
const open = async (page: Page, label: string) => {
  const field = page.getByRole("textbox", { name: label });
  await field.locator("..").getByRole("button", { name: "Open calendar" }).click();
  await expect(popup(page)).toBeVisible();
  return field;
};

// Base UI only: on Radix pages the Base UI version is used, as the CLI installs it.
for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-32 DateRangePicker (${primitives})`, () => {
    test.use({ locale: "en-GB" });

    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(today);
      await page.goto(`/preview/date-range-picker?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("the first pick sets the start; the second sets the end", async ({ page }) => {
      await open(page, "Report period");
      await expect(popup(page).getByRole("grid", { name: "November 2026" })).toBeVisible();
      await expect(popup(page).getByRole("grid", { name: "December 2026" })).toBeVisible();
      await day(page, "Monday, 9 November 2026").click();
      await expect(day(page, "Monday, 9 November 2026")).toHaveAttribute("data-range-start", "");
      await expect(summary(page)).toHaveText("9 Nov · Pick the end date");
      await day(page, "Saturday, 14 November 2026").click();
      await expect(day(page, "Saturday, 14 November 2026")).toHaveAttribute("data-range-end", "");
      await expect(summary(page)).toHaveText("9 – 14 Nov · 6 days");
    });

    test('counts "5 nights" with count="nights"', async ({ page }) => {
      await open(page, "Stay");
      await day(page, "Monday, 9 November 2026").click();
      await day(page, "Saturday, 14 November 2026").click();
      await expect(summary(page)).toHaveText("9 – 14 Nov · 5 nights");
    });

    test("Shift + Right on the end day extends the range by one day", async ({ page }) => {
      await open(page, "Report period");
      await day(page, "Monday, 9 November 2026").click();
      await day(page, "Saturday, 14 November 2026").click();
      await expect(day(page, "Saturday, 14 November 2026")).toBeFocused();
      await page.keyboard.press("Shift+ArrowRight");
      await expect(day(page, "Sunday, 15 November 2026")).toHaveAttribute("data-range-end", "");
      await expect(day(page, "Sunday, 15 November 2026")).toBeFocused();
      await expect(summary(page)).toHaveText("9 – 15 Nov · 7 days");
    });

    test("a preset and Apply show the range in the field", async ({ page }) => {
      const field = await open(page, "Report period");
      const presets = popup(page).getByRole("group", { name: "Presets" });
      await expect(presets.getByRole("button")).toHaveText([
        "Last 7 days",
        "Last 30 days",
        "This quarter",
        "Custom",
      ]);
      await presets.getByRole("button", { name: "Last 7 days" }).click();
      await expect(summary(page)).toHaveText("8 – 14 Nov · 7 days");
      await popup(page).getByRole("button", { name: "Apply" }).click();
      await expect(popup(page)).toBeHidden();
      await expect(field).toHaveValue("8 Nov – 14 Nov 2026");
      await expect(field).toBeFocused();
    });

    test('picking 9 and 14 Nov and Apply shows "9 Nov – 14 Nov 2026"', async ({ page }) => {
      const field = await open(page, "Report period");
      await day(page, "Monday, 9 November 2026").click();
      await day(page, "Saturday, 14 November 2026").click();
      await popup(page).getByRole("button", { name: "Apply" }).click();
      await expect(field).toHaveValue("9 Nov – 14 Nov 2026");
    });

    test('a typed "14 Nov – 9 Nov 2026" shows "End date is before the start"', async ({ page }) => {
      const field = page.getByRole("textbox", { name: "Report period" });
      await field.fill("14 Nov – 9 Nov 2026");
      await page.keyboard.press("Tab");
      await expect(page.getByText("End date is before the start")).toBeVisible();
      await expect(field).toHaveAttribute("aria-invalid", "true");
    });

    test("a booked night inside the span refuses the end", async ({ page }) => {
      // 23 and 24 November are booked in the demo.
      await open(page, "Stay");
      await day(page, "Friday, 20 November 2026").click();
      await day(page, "Thursday, 26 November 2026").click();
      await expect(day(page, "Thursday, 26 November 2026")).not.toHaveAttribute(
        "data-range-end",
        "",
      );
      await expect(day(page, "Friday, 20 November 2026")).toHaveAttribute("data-range-start", "");
      await expect(popup(page).getByRole("button", { name: "Apply" })).toBeDisabled();
      await expect(summary(page)).toHaveText(
        "That range includes days that aren't available. Pick another end.",
      );
    });

    test("Cancel drops the picked range", async ({ page }) => {
      const field = await open(page, "Report period");
      await day(page, "Monday, 9 November 2026").click();
      await day(page, "Saturday, 14 November 2026").click();
      await popup(page).getByRole("button", { name: "Cancel" }).click();
      await expect(popup(page)).toBeHidden();
      await expect(field).toHaveValue("");
    });

    test("the popover is about 560 px wide with two months side by side", async ({ page }) => {
      await open(page, "Report period");
      // Measure once the popover has finished opening, both months in the same frame.
      await popup(page).evaluate((el) =>
        Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)),
      );
      const width = (await rect(popup(page))).width;
      expect(width).toBeGreaterThanOrEqual(560);
      expect(width).toBeLessThanOrEqual(660);
      await expect(popup(page).getByRole("grid", { name: "November 2026" })).toBeVisible();
      await expect(popup(page).getByRole("grid", { name: "December 2026" })).toBeVisible();
      const [november, december] = await popup(page).evaluate((el) =>
        Array.from(el.querySelectorAll("[role=grid]"), (grid) => {
          const { top, left, right } = grid.getBoundingClientRect();
          return { top, left, right };
        }),
      );
      if (!november || !december) throw new Error("no months");
      expect(Math.round(november.top)).toBe(Math.round(december.top));
      expect(december.left).toBeGreaterThan(november.right);
    });
  });
}
