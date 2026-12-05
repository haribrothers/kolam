import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-20 Stepper (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/stepper?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("on step 2 of 3, step 1 shows a check and step 2 has aria-current", async ({ page }) => {
      const setup = page.getByRole("list", { name: "Workspace setup" });
      const account = setup.getByRole("listitem").nth(0);
      await expect(account.locator("[data-slot=stepper-indicator] svg")).toBeVisible();
      const current = setup.locator('[aria-current="step"]');
      await expect(current).toHaveCount(1);
      await expect(current).toContainText("Team");
      const size = await account
        .locator("[data-slot=stepper-indicator]")
        .evaluate((el) => [el.getBoundingClientRect().width, el.getBoundingClientRect().height]);
      expect(size).toEqual([24, 24]);
    });

    test("tabs through completed steps as buttons and skips future steps", async ({ page }) => {
      const setup = page.getByRole("list", { name: "Workspace setup" });
      const account = setup.getByRole("button", { name: /^Account/ });
      const team = setup.getByRole("button", { name: /^Team/ });
      const theme = setup.getByRole("button", { name: /^Theme/ });
      await expect(theme).toBeDisabled();
      await page.keyboard.press("Tab");
      await expect(account).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(team).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(page.getByRole("button", { name: "Back" })).toBeFocused();

      await page.getByRole("button", { name: "Next" }).click();
      await expect(theme).toBeEnabled();
      await expect(theme).toHaveAttribute("aria-current", "step");
      await account.click();
      await expect(page.getByText("Step 1 of 3: Account")).toBeVisible();
      await expect(account).toHaveAttribute("aria-current", "step");
    });

    test('shows "!" in danger with the error text on a step with an error', async ({ page }) => {
      const checkout = page.getByRole("list", { name: "Checkout" });
      const payment = checkout.getByRole("listitem").nth(1);
      const indicator = payment.locator("[data-slot=stepper-indicator]");
      await expect(indicator).toHaveText("!");
      await expect(payment.getByText("Card was declined")).toBeVisible();
      const colours = await page.evaluate(() => {
        const probe = document.createElement("span");
        probe.style.color = "var(--danger-text)";
        document.querySelector("main")?.append(probe);
        const danger = getComputedStyle(probe).color;
        probe.remove();
        return danger;
      });
      await expect.poll(() => indicator.evaluate((el) => getComputedStyle(el).color)).toBe(colours);
      await expect
        .poll(() =>
          payment.getByText("Card was declined").evaluate((el) => getComputedStyle(el).color),
        )
        .toBe(colours);
    });
  });
}
