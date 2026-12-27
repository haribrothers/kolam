import { expect, test } from "@playwright/test";
import { openBlock } from "./support/block-preview";

test.describe("US-BLK-27 Reset-password form", () => {
  test("says a link is on its way and keeps the focus on Resend link", async ({ page }) => {
    const block = await openBlock(page, "reset-01", { width: 390 });
    await block.getByRole("textbox", { name: "Work email" }).fill("leo@mangomobility.example");
    await block.getByRole("button", { name: "Send reset link" }).click();
    await expect(
      block.getByText(
        "If an account exists for that email, a link is on its way. It works for 30 minutes.",
      ),
    ).toBeVisible();
    const resend = block.getByRole("button", { name: "Resend link" });
    await expect(resend).toBeFocused();
    await expect(resend).toHaveAttribute("aria-disabled", "true");
  });
});
