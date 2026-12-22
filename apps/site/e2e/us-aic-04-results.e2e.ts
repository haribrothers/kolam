import { expect, test } from "@playwright/test";
import { openBlock } from "./support/block-preview";

test.describe("US-AIC-04 Offer result cards, follow-up suggestions and checkpoints", () => {
  test("opens the result from anywhere on its card", async ({ page, context }) => {
    const chat = await openBlock(page, "agent-chat-01");
    const opened = context.waitForEvent("page");
    await chat.locator("[data-artifact]").click({ position: { x: 40, y: 30 } });
    expect((await opened).url()).toContain("/preview/data-table-01");
  });

  test("reaches the follow-ups with Tab before the prompt", async ({ page }) => {
    const chat = await openBlock(page, "agent-chat-01");
    await chat.getByRole("button", { name: "Show the diff" }).focus();
    await page.keyboard.press("Tab");
    await expect(chat.getByRole("button", { name: "Remove api/customers.ts" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(chat.getByRole("textbox", { name: "Message" })).toBeFocused();
  });

  test("gives the focus back to Restore on Cancel, and restores once confirmed", async ({
    page,
  }) => {
    const chat = await openBlock(page, "agent-chat-01");
    const restore = chat.getByRole("button", { name: "Restore" });
    await restore.click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
    await expect(restore).toBeFocused();
    await restore.click();
    await page.getByRole("button", { name: "Restore files" }).click();
    await expect(page.locator("[data-slot=sample-note]")).toHaveText(
      "The 3 files are back as they were.",
    );
  });
});
