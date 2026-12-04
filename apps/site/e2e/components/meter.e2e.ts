import { expect, type Locator, test } from "@playwright/test";

/** The indicator's colour, and the colour the given token resolves to. */
const colours = (indicator: Locator, token: string) =>
  indicator.evaluate((el, name) => {
    const probe = document.createElement("span");
    probe.style.background = `var(${name})`;
    document.body.append(probe);
    const expected = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return [getComputedStyle(el).backgroundColor, expected];
  }, token);

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-25 Meter (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/meter?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test('turns warning and says "Nearly full" when seats cross high', async ({ page }) => {
      const seats = page.getByTestId("seats");
      const meter = seats.getByRole("meter", { name: "Seats" });
      const indicator = seats.locator("[data-slot=meter-indicator]");
      await expect(meter).toHaveAttribute("aria-valuetext", "7 of 10");
      const [okColour, success] = await colours(indicator, "--success");
      expect(okColour).toBe(success);
      await seats.getByRole("button", { name: "Add a seat" }).click();
      await expect(meter).toHaveAttribute("aria-valuetext", "8 of 10, Nearly full");
      await expect(seats.getByText("Nearly full")).toBeVisible();
      await expect
        .poll(async () => {
          const [now, warning] = await colours(indicator, "--warning");
          return now === warning;
        })
        .toBe(true);
    });

    test('uses danger with "Limit reached this month" when full', async ({ page }) => {
      const meter = page.getByRole("meter", { name: "AI generations" });
      await expect(meter).toHaveAttribute("aria-valuetext", "500 of 500, Limit reached this month");
      await expect(page.getByText("Limit reached this month")).toBeVisible();
      const [now, danger] = await colours(meter.locator("[data-slot=meter-indicator]"), "--danger");
      expect(now).toBe(danger);
    });

    test("is 8 px tall", async ({ page }) => {
      const track = page
        .getByRole("meter", { name: "Storage" })
        .locator("[data-slot=meter-indicator]")
        .locator("..");
      expect((await track.boundingBox())?.height).toBe(8);
    });
  });
}
