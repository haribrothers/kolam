import { expect, type Page, test } from "@playwright/test";

// Today is Thursday 12 November 2026.
const today = new Date(2026, 10, 12, 10);

const booking = (page: Page) => page.getByRole("group", { name: "Booking date" });
const day = (page: Page, name: string) => booking(page).getByRole("button", { name });
const header = (page: Page) =>
  booking(page)
    .getByRole("columnheader")
    .evaluateAll((cells) => cells.map((c) => c.textContent).join(" "));

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-31 Calendar (${primitives})`, () => {
    test.use({ locale: "en-GB" });

    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(today);
      await page.goto(`/preview/calendar?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("arrows move by day and week, Page Up/Down by month, Home/End to the week ends", async ({
      page,
    }) => {
      await day(page, "Thursday, 12 November 2026").focus();
      await page.keyboard.press("ArrowRight");
      await expect(day(page, "Friday, 13 November 2026")).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(day(page, "Friday, 20 November 2026")).toBeFocused();
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("ArrowLeft");
      await expect(day(page, "Thursday, 12 November 2026")).toBeFocused();
      await page.keyboard.press("PageDown");
      await expect(day(page, "Saturday, 12 December 2026")).toBeFocused();
      await expect(booking(page).getByText("December 2026")).toBeVisible();
      await page.keyboard.press("PageUp");
      await expect(day(page, "Thursday, 12 November 2026")).toBeFocused();
      await page.keyboard.press("Home");
      await expect(day(page, "Monday, 9 November 2026")).toBeFocused();
      await page.keyboard.press("End");
      await expect(day(page, "Sunday, 15 November 2026")).toBeFocused();
    });

    test("Enter picks the focused day", async ({ page }) => {
      await day(page, "Thursday, 12 November 2026").focus();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Enter");
      await expect(page.getByText("Booked for 13 Nov 2026")).toBeVisible();
    });

    test('the header reads "Mo Tu We Th Fr Sa Su" for a Monday-first locale', async ({ page }) => {
      await expect(booking(page).getByText("November 2026")).toBeVisible();
      expect(await header(page)).toBe("Mo Tu We Th Fr Sa Su");
    });

    test("today has a ring, disabled days are struck through and outside days are faint", async ({
      page,
    }) => {
      const todayCell = day(page, "Thursday, 12 November 2026");
      await expect(todayCell).toHaveAttribute("aria-current", "date");
      const ring = await todayCell.evaluate((el) => {
        const style = getComputedStyle(el);
        return { width: style.borderTopWidth, color: style.borderTopColor };
      });
      expect(ring.width).toBe("1px");
      expect(ring.color).not.toBe("rgba(0, 0, 0, 0)");

      // Sundays are closed in the demo.
      const sunday = day(page, "Sunday, 15 November 2026");
      await expect(sunday).toHaveAttribute("aria-disabled", "true");
      expect(await sunday.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe(
        "line-through",
      );
      await sunday.click({ force: true });
      await expect(page.getByText("Pick a day. Sundays are closed.")).toBeVisible();

      const outside = booking(page).locator("[data-day]").first();
      await expect(outside).toHaveAttribute("data-day", "26");
      const [faint, normal] = await Promise.all([
        outside.evaluate((el) => getComputedStyle(el).color),
        day(page, "Monday, 2 November 2026").evaluate((el) => getComputedStyle(el).color),
      ]);
      expect(faint).not.toBe(normal);
      expect(await outside.evaluate((el) => getComputedStyle(el, "::before").content)).toBe('"26"');
    });

    test("day cells are 32 px", async ({ page }) => {
      const box = await day(page, "Thursday, 12 November 2026").boundingBox();
      expect(box?.width).toBe(32);
      expect(box?.height).toBe(32);
    });

    test("arrows follow the reading direction in right-to-left text", async ({ page }) => {
      await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
      await day(page, "Thursday, 12 November 2026").focus();
      await page.keyboard.press("ArrowRight");
      await expect(day(page, "Wednesday, 11 November 2026")).toBeFocused();
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("ArrowLeft");
      await expect(day(page, "Friday, 13 November 2026")).toBeFocused();
    });

    test("the two-month range variant picks a start, then an end", async ({ page }) => {
      const stay = page.getByRole("group", { name: "Stay" });
      await expect(stay.getByRole("grid", { name: "November 2026" })).toBeVisible();
      await expect(stay.getByRole("grid", { name: "December 2026" })).toBeVisible();
      await stay.getByRole("button", { name: "Saturday, 28 November 2026" }).click();
      await stay.getByRole("button", { name: "Thursday, 3 December 2026" }).click();
      await expect(page.getByText("Staying 28 Nov – 3 Dec")).toBeVisible();
      const band = stay.getByRole("button", { name: "Tuesday, 1 December 2026" });
      await expect(band).toHaveAttribute("data-in-range", "");
      // The band fades in, so wait for its colour rather than reading it once.
      await expect
        .poll(() => band.evaluate((el) => getComputedStyle(el).backgroundColor))
        .not.toBe("rgba(0, 0, 0, 0)");
    });
  });

  test.describe(`US-CMP-31 Calendar in a Sunday-first locale (${primitives})`, () => {
    test.use({ locale: "en-US" });

    test("the header starts on Sunday", async ({ page }) => {
      await page.clock.setFixedTime(today);
      await page.goto(`/preview/calendar?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      await expect(booking(page).getByText("November 2026")).toBeVisible();
      expect(await header(page)).toBe("Su Mo Tu We Th Fr Sa");
    });
  });

  test.describe(`US-CMP-31 Calendar on touch (${primitives})`, () => {
    test.use({
      locale: "en-GB",
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 800 },
    });

    test("day cells are 44 px on touch screens", async ({ page }) => {
      await page.clock.setFixedTime(today);
      await page.goto(`/preview/calendar?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      const box = await day(page, "Thursday, 12 November 2026").boundingBox();
      expect(box?.width).toBe(44);
      expect(box?.height).toBe(44);
    });
  });
}
