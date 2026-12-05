import { expect, type Page, test } from "@playwright/test";

/** The field as it reads on screen: "09 : 30 AM" or "09 : 30". */
async function shown(page: Page, label: string): Promise<string> {
  const field = page.getByRole("group", { name: label });
  const parts = await field.getByRole("spinbutton").allTextContents();
  const [hours, minutes, period] = parts;
  return period ? `${hours} : ${minutes} ${period}` : `${hours} : ${minutes}`;
}

// The time picker has no primitive of its own; its list opens in the installed popover.
for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-33 TimePicker (${primitives})`, () => {
    test.use({ locale: "en-US" });
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/time-picker?primitives=${primitives}`);
    });

    test("Up on the minutes adds the step; Left moves focus to the hours", async ({ page }) => {
      const field = page.getByRole("group", { name: "Starts at" });
      const minutes = field.getByRole("spinbutton", { name: "Minutes" });
      await minutes.click();
      await page.keyboard.press("ArrowUp");
      await expect(minutes).toHaveText("35");
      await expect(page.getByText("Chosen: 09:35")).toBeVisible();
      await page.keyboard.press("ArrowLeft");
      await expect(field.getByRole("spinbutton", { name: "Hours" })).toBeFocused();
    });

    test('a 12-hour locale shows "09 : 30 AM"', async ({ page }) => {
      expect(await shown(page, "Starts at")).toBe("09 : 30 AM");
    });

    test('typing "25" in the 24-hour hours says "Hours go up to 23"', async ({ page }) => {
      const field = page.getByRole("group", { name: "Daily reminder (24-hour)" });
      const hours = field.getByRole("spinbutton", { name: "Hours" });
      await hours.click();
      await page.keyboard.type("25");
      await expect(hours).toHaveText("25");
      await expect(page.getByText("Hours go up to 23")).toBeVisible();
      await expect(hours).toHaveAttribute("aria-invalid", "true");
      // The field shows the danger border, unlike a field at rest.
      const border = (el: Element) => getComputedStyle(el).borderTopColor;
      const atRest = await page.getByRole("group", { name: "Ends at" }).evaluate(border);
      await expect.poll(() => field.evaluate(border)).not.toBe(atRest);
      await hours.press("Backspace");
      await page.keyboard.type("21");
      await expect(page.getByText("Hours go up to 23")).toHaveCount(0);
      await expect(hours).not.toHaveAttribute("aria-invalid", "true");
    });

    test("the list opens under the field with times 15 minutes apart", async ({ page }) => {
      const field = page.getByRole("group", { name: "Ends at" });
      await field.getByRole("button", { name: "Show times" }).click();
      const list = page.getByRole("listbox", { name: "Times" });
      await expect(list).toBeVisible();
      const options = await list.getByRole("option").allTextContents();
      const nine = options.indexOf("09:00 AM");
      expect(options.slice(nine, nine + 4)).toEqual([
        "09:00 AM",
        "09:15 AM",
        "09:30 AM",
        "09:45 AM",
      ]);
      const selected = list.getByRole("option", { selected: true });
      await expect(selected).toHaveText("10:00 AM");
      await expect(selected).toBeFocused();
      await expect(selected).toBeInViewport();
      const fieldBox = await field.boundingBox();
      const listBox = await list.boundingBox();
      expect(listBox?.y ?? 0).toBeGreaterThanOrEqual((fieldBox?.y ?? 0) + (fieldBox?.height ?? 0));
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await expect(list).toBeHidden();
      expect(await shown(page, "Ends at")).toBe("10 : 15 AM");
    });

    test("is 38 px tall at md and shows the accent on the focused segment", async ({ page }) => {
      const field = page.getByRole("group", { name: "Starts at" });
      expect((await field.boundingBox())?.height).toBe(38);
      const minutes = field.getByRole("spinbutton", { name: "Minutes" });
      const before = await minutes.evaluate((el) => getComputedStyle(el).backgroundColor);
      await minutes.focus();
      await expect
        .poll(() => minutes.evaluate((el) => getComputedStyle(el).backgroundColor))
        .not.toBe(before);
      await expect
        .poll(() => field.evaluate((el) => getComputedStyle(el).boxShadow))
        .not.toBe("none");
    });
  });
}

test.describe("US-CMP-33 TimePicker in a 24-hour locale", () => {
  test.use({ locale: "en-GB" });

  test('shows "09 : 30" without AM/PM', async ({ page }) => {
    await page.goto("/preview/time-picker");
    await expect.poll(() => shown(page, "Starts at")).toBe("09 : 30");
    await expect(
      page.getByRole("group", { name: "Starts at" }).getByRole("spinbutton", { name: "AM or PM" }),
    ).toHaveCount(0);
  });
});
