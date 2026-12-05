import { expect, type Locator, type Page, test } from "@playwright/test";

// Today is Tuesday 17 November 2026.
const today = new Date(2026, 10, 17, 10);

const rect = (locator: Locator) =>
  locator.evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
const field = (page: Page) => page.getByRole("textbox", { name: "Check-in" });
const popup = (page: Page) => page.getByRole("dialog", { name: "Choose date" });

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-31 DatePicker (${primitives})`, () => {
    test.use({ locale: "en-GB" });

    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(today);
      await page.goto(`/preview/date-picker?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test('shows the format hint "DD/MM/YYYY" when empty', async ({ page }) => {
      await expect(field(page)).toHaveAttribute("placeholder", "DD/MM/YYYY");
      await expect(field(page)).toHaveValue("");
    });

    for (const typed of ["18/11/2026", "18 Nov 2026", "tomorrow"]) {
      test(`reads "${typed}" as 18 Nov 2026 when the field loses focus`, async ({ page }) => {
        await field(page).fill(typed);
        await page.keyboard.press("Tab");
        await expect(field(page)).toHaveValue("18 Nov 2026");
      });
    }

    test('says "February has 28 days in 2026" for 31/02/2026', async ({ page }) => {
      await field(page).fill("31/02/2026");
      await page.keyboard.press("Tab");
      await expect(page.getByText("February has 28 days in 2026")).toBeVisible();
      await expect(field(page)).toHaveAttribute("aria-invalid", "true");
      await expect(field(page)).toHaveValue("31/02/2026");
    });

    for (const key of ["ArrowDown", "Alt+ArrowDown"]) {
      test(`${key} opens the calendar; Esc closes it and keeps the typed text`, async ({
        page,
      }) => {
        await field(page).fill("18/11/2026");
        await page.keyboard.press(key);
        await expect(popup(page)).toBeVisible();
        await expect(
          popup(page).getByRole("button", { name: "Wednesday, 18 November 2026" }),
        ).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(popup(page)).toBeHidden();
        await expect(field(page)).toHaveValue("18/11/2026");
        await expect(field(page)).toBeFocused();
      });
    }

    test("the calendar opens below the field, lined up with its start", async ({ page }) => {
      await page.getByRole("button", { name: "Open calendar" }).click();
      await expect(popup(page)).toBeVisible();
      const box = await rect(field(page));
      await expect
        .poll(async () => {
          const panel = await rect(popup(page));
          return [Math.round(panel.top - box.bottom), Math.round(panel.left - box.left)];
        })
        .toEqual([4, 0]);
      // Today has the ring and the focus.
      const todayCell = popup(page).getByRole("button", { name: "Tuesday, 17 November 2026" });
      await expect(todayCell).toHaveAttribute("aria-current", "date");
      await expect(todayCell).toBeFocused();
    });

    test("picks a day with the keyboard and returns focus to the field", async ({ page }) => {
      await field(page).focus();
      await page.keyboard.press("ArrowDown");
      await expect(
        popup(page).getByRole("button", { name: "Tuesday, 17 November 2026" }),
      ).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Enter");
      await expect(popup(page)).toBeHidden();
      await expect(field(page)).toHaveValue("18 Nov 2026");
      await expect(field(page)).toBeFocused();
    });

    test('"Next Monday" sets 23 Nov 2026 on Tuesday 17 Nov 2026', async ({ page }) => {
      await page.getByRole("button", { name: "Open calendar" }).click();
      const presets = popup(page).getByRole("group", { name: "Presets" });
      await expect(presets.getByRole("button")).toHaveText([
        "Today",
        "Tomorrow",
        "Next Monday",
        "In 2 weeks",
      ]);
      await presets.getByRole("button", { name: "Next Monday" }).click();
      await expect(popup(page)).toBeHidden();
      await expect(field(page)).toHaveValue("23 Nov 2026");
    });

    test("the button-only variant opens the calendar and shows the date", async ({ page }) => {
      const trigger = page.getByRole("button", { name: "Due date Pick a date" });
      await trigger.click();
      await popup(page).getByRole("button", { name: "Friday, 20 November 2026" }).click();
      await expect(page.getByRole("button", { name: "Due date 20 Nov 2026" })).toBeFocused();
    });
  });

  test.describe(`US-CMP-31 DatePicker in a US locale (${primitives})`, () => {
    test.use({ locale: "en-US" });

    test("the hint and reading follow the locale", async ({ page }) => {
      await page.clock.setFixedTime(today);
      await page.goto(`/preview/date-picker?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      await expect(field(page)).toHaveAttribute("placeholder", "MM/DD/YYYY");
      await field(page).fill("11/18/2026");
      await page.keyboard.press("Tab");
      await expect(field(page)).toHaveValue("Nov 18, 2026");
    });
  });
}
