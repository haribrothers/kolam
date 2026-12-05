import { expect, type Page, test } from "@playwright/test";

// The device is in Kolkata and the clock is fixed, so offsets and "detected" are known.
test.use({ timezoneId: "Asia/Kolkata", locale: "en-US" });

async function open(page: Page, query: string) {
  await page.getByRole("combobox", { name: "Time zone", exact: true }).click();
  const search = page.getByRole("combobox", { name: "Search time zones" });
  await search.pressSequentially(query);
  return page.getByRole("listbox");
}

// Time zone select is Base UI only; with Radix chosen, the Base UI file serves both.
for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-33 TimeZoneSelect (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(new Date("2026-12-05T06:30:00Z"));
      await page.goto(`/preview/time-zone-select?primitives=${primitives}`);
    });

    test('shows "Asia/Kolkata" and "UTC+5:30" when closed', async ({ page }) => {
      const trigger = page.getByRole("combobox", { name: "Time zone", exact: true });
      await expect(trigger).toContainText("Asia/Kolkata");
      await expect(trigger).toContainText("UTC+5:30");
    });

    test('typing "kol" lists Kolkata and Kolhapur, India, under the trigger', async ({ page }) => {
      const list = await open(page, "kol");
      const options = list.getByRole("option");
      await expect(options).toHaveCount(2);
      await expect(options.nth(0)).toContainText("Kolkata, India");
      await expect(options.nth(0)).toContainText("UTC+5:30");
      await expect(options.nth(1)).toHaveText("Kolhapur, IndiaUTC+5:30");
      const trigger = await page
        .getByRole("combobox", { name: "Time zone", exact: true })
        .boundingBox();
      const popup = await page.locator("[data-slot=time-zone-select-popup]").boundingBox();
      expect(popup?.y ?? 0).toBeGreaterThanOrEqual((trigger?.y ?? 0) + (trigger?.height ?? 0));
    });

    test('lists the device zone first, with "Detected from this device"', async ({ page }) => {
      const list = await open(page, "");
      const first = list.getByRole("option").first();
      await expect(first).toContainText("Kolkata, India");
      await expect(first).toContainText("Detected from this device");
      await expect(list.getByText("Detected from this device")).toHaveCount(1);
    });

    test("picks a zone with the keyboard", async ({ page }) => {
      await open(page, "tokyo");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      const trigger = page.getByRole("combobox", { name: "Time zone", exact: true });
      await expect(trigger).toContainText("Asia/Tokyo");
      await expect(trigger).toContainText("UTC+9");
      await expect(page.getByText("Meetings are shown in Asia/Tokyo.")).toBeVisible();
    });

    test("shows the current time with showCurrentTime", async ({ page }) => {
      // 06:30 UTC on 5 December is 6:30 in London.
      await expect(page.getByRole("combobox", { name: "Teammate's time zone" })).toContainText(
        "6:30",
      );
    });
  });
}

test.describe("US-CMP-33 TimeZoneSelect offsets follow daylight saving", () => {
  for (const [date, offset] of [
    ["2026-07-15T12:00:00Z", "UTC-4"],
    ["2026-12-05T12:00:00Z", "UTC-5"],
  ] as const) {
    test(`New York is ${offset} on ${date.slice(0, 10)}`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(date));
      await page.goto("/preview/time-zone-select");
      const list = await open(page, "new york");
      await expect(list.getByRole("option")).toHaveText([`New York, United States${offset}`]);
    });
  }
});
