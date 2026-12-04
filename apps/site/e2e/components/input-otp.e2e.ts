import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"]) {
  test.describe(`US-CMP-05 InputOtp (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/input-otp?primitives=${primitives}`);
    });

    const code = (page: import("@playwright/test").Page) =>
      page.getByRole("group", { name: "Verification code" }).getByRole("textbox");

    test('fills every box when "481902" is pasted, and completes once', async ({ page }) => {
      const slots = code(page);
      await slots.first().click();
      await slots.first().evaluate((el) => {
        const data = new DataTransfer();
        data.setData("text/plain", "481902");
        el.dispatchEvent(
          new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
        );
      });
      await expect(slots).toHaveCount(6);
      for (const [index, digit] of [..."481902"].entries()) {
        await expect(slots.nth(index)).toHaveValue(digit);
      }
      await expect(page.getByRole("status").first()).toHaveText("Verified");
    });

    test("shows danger borders and the message for an expired code", async ({ page }) => {
      const slots = code(page);
      await slots.first().click();
      await page.keyboard.type("123456");
      await expect(page.getByText("That code has expired. Send a new one.")).toBeVisible();
      for (let index = 0; index < 6; index++) {
        await expect(slots.nth(index)).toHaveAttribute("aria-invalid", "true");
      }
      const danger = await page.evaluate(() => {
        const probe = document.createElement("div");
        probe.style.color = "var(--danger)";
        document.body.append(probe);
        const colour = getComputedStyle(probe).color;
        probe.remove();
        return colour;
      });
      await expect
        .poll(() => slots.first().evaluate((el) => getComputedStyle(el).borderColor))
        .toBe(danger);
    });

    test("boxes are 40 px tall at md and 48 px at lg, and only the first offers the code", async ({
      page,
    }) => {
      const slots = code(page);
      expect((await slots.first().boundingBox())?.height).toBe(40);
      const pin = page.getByRole("group", { name: "PIN" }).getByRole("textbox");
      expect((await pin.first().boundingBox())?.height).toBe(48);
      await expect(slots.first()).toHaveAttribute("autocomplete", "one-time-code");
      await expect(slots.nth(1)).toHaveAttribute("autocomplete", "off");
    });

    test("moves forward while typing, back on Backspace and with the arrows", async ({ page }) => {
      const slots = code(page);
      await slots.first().click();
      await page.keyboard.type("48");
      await expect(slots.nth(2)).toBeFocused();
      await page.keyboard.press("Backspace");
      await expect(slots.nth(1)).toBeFocused();
      await page.keyboard.press("ArrowLeft");
      await expect(slots.nth(0)).toBeFocused();
    });
  });
}
