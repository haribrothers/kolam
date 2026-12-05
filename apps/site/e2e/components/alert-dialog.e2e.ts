import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-12 Alert dialog (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/alert-dialog?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test('focus starts on "Cancel" and clicking the scrim does not close it', async ({ page }) => {
      await page.getByRole("button", { name: "Delete dashboard" }).click();
      const dialog = page.getByRole("alertdialog", { name: "Delete Acme dashboard?" });
      await expect(dialog).toBeVisible();
      await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
      await page.mouse.click(8, 8);
      await page.waitForTimeout(300);
      await expect(dialog).toBeVisible();
    });

    test("keeps Tab inside, and Esc cancels and returns focus", async ({ page }) => {
      const trigger = page.getByRole("button", { name: "Delete dashboard" });
      await trigger.click();
      await expect(page.getByRole("alertdialog")).toBeVisible();
      for (let i = 0; i < 4; i++) {
        await page.keyboard.press("Tab");
        // Focus may pass through an edge guard for a moment before it wraps.
        await expect
          .poll(() =>
            page.evaluate(() => Boolean(document.activeElement?.closest("[role=alertdialog]"))),
          )
          .toBe(true);
      }
      await page.keyboard.press("Escape");
      await expect(page.getByRole("alertdialog")).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(page.getByRole("status")).toHaveText("");
    });

    test("runs the destructive action", async ({ page }) => {
      await page.getByRole("button", { name: "Delete dashboard" }).click();
      await page.getByRole("button", { name: "Delete", exact: true }).click();
      await expect(page.getByRole("alertdialog")).toBeHidden();
      await expect(page.getByRole("status")).toHaveText("Deleted Acme dashboard");
    });

    test('keeps "Delete team" disabled until "acme" is typed', async ({ page }) => {
      await page.getByRole("button", { name: "Delete team" }).click();
      await expect(page.getByRole("alertdialog", { name: "Delete the Acme team?" })).toBeVisible();
      const field = page.getByRole("textbox", { name: "Type acme to confirm" });
      await expect(field).toBeFocused();
      const action = page.getByRole("alertdialog").getByRole("button", { name: "Delete team" });
      await field.pressSequentially("acm");
      await expect(action).toBeDisabled();
      await field.pressSequentially("e");
      await expect(action).toBeEnabled();
      await action.click();
      await expect(page.getByRole("alertdialog")).toBeHidden();
      await expect(page.getByRole("status")).toHaveText("Deleted the Acme team");
    });
  });
}
