import { expect, test } from "@playwright/test";

const summary = (page: import("@playwright/test").Page, name: string) =>
  page.getByRole("group", { name }).locator("[data-slot=recurrence-editor-summary]");

// The recurrence editor has no primitive of its own; its controls are the installed components.
for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-34 RecurrenceEditor (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/recurrence-editor?primitives=${primitives}`);
    });

    test("reads the weekday rule back as a sentence with the next three dates", async ({
      page,
    }) => {
      await expect(summary(page, "Stand-up repeats")).toHaveText(
        "Every weekday, 10 times. Next: Mon 30 Nov, Tue 1 Dec, Wed 2 Dec.",
      );
    });

    test("writes the RRULE and gives back the same text when a change is undone", async ({
      page,
    }) => {
      const editor = page.getByRole("group", { name: "Stand-up repeats" });
      const rule = page.locator("code");
      await expect(rule).toHaveText("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;COUNT=10");
      await editor.getByRole("button", { name: "Wednesday" }).click();
      await expect(rule).toHaveText("FREQ=WEEKLY;BYDAY=MO,TU,TH,FR;COUNT=10");
      await editor.getByRole("button", { name: "Wednesday" }).click();
      await expect(rule).toHaveText("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;COUNT=10");
      await editor.getByRole("radio", { name: "Never" }).click();
      await expect(rule).toHaveText("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR");
      await expect(editor.getByRole("textbox", { name: "Number of times" })).toHaveCount(0);
      await editor.getByRole("radio", { name: "After" }).click();
      await expect(editor.getByRole("textbox", { name: "Number of times" })).toHaveValue("10");
      await expect(rule).toHaveText("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;COUNT=10");
    });

    test("weekday chips are named toggle buttons that keep a keyboard path", async ({ page }) => {
      const editor = page.getByRole("group", { name: "Stand-up repeats" });
      const saturday = editor.getByRole("button", { name: "Saturday" });
      await expect(saturday).toHaveAttribute("aria-pressed", "false");
      await expect(saturday).toHaveText("S");
      await saturday.focus();
      await page.keyboard.press("Space");
      await expect(saturday).toHaveAttribute("aria-pressed", "true");
      await expect(summary(page, "Stand-up repeats")).toContainText(
        "Every Monday, Tuesday, Wednesday, Thursday, Friday and Saturday, 10 times.",
      );
      await expect(editor.getByRole("button", { name: "Monday" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    test('the monthly rule reads "Last Monday of every month, no end date."', async ({ page }) => {
      const editor = page.getByRole("group", { name: "Team review repeats" });
      await expect(editor.getByRole("radio", { name: "On the last Monday" })).toBeChecked();
      await expect(editor.locator("[data-slot=recurrence-editor-sentence]")).toHaveText(
        "Last Monday of every month, no end date.",
      );
    });

    test('"On date" shows a date picker that sets the end date', async ({ page }) => {
      const editor = page.getByRole("group", { name: "Stand-up repeats" });
      const rule = page.locator("code");
      await editor.getByRole("radio", { name: "On date" }).click();
      await expect(rule).toHaveText("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;UNTIL=20270228");
      const end = editor.getByRole("textbox", { name: "End date" });
      await expect(end).toBeVisible();
      await expect(editor.getByRole("textbox", { name: "Number of times" })).toHaveCount(0);
      await end.fill("15 Jan 2027");
      await end.press("Tab");
      await expect(rule).toHaveText("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;UNTIL=20270115");
      await expect(summary(page, "Stand-up repeats")).toContainText(
        "Every weekday, until 15 Jan 2027.",
      );
    });

    test("the panel is 360 px wide", async ({ page }) => {
      const box = await page.getByRole("group", { name: "Stand-up repeats" }).boundingBox();
      expect(box?.width).toBe(360);
    });
  });
}
