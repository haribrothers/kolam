import { expect, test } from "@playwright/test";
import { openBlock } from "./support/block-preview";

test.describe("US-AIC-31 Write prompts with files, a model choice and context use", () => {
  for (const dir of ["ltr", "rtl"] as const) {
    test(`shows the mention list under the caret and inserts a chip · ${dir}`, async ({ page }) => {
      const prompt = await openBlock(page, "ai-prompt-input", { query: `?state=empty&dir=${dir}` });
      const field = prompt.getByRole("textbox");
      await field.click();
      await field.pressSequentially("Ask @as");
      const list = page.getByRole("listbox", { name: "Mention" });
      await expect(list.getByRole("option", { name: "Asha Rao" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      const box = await field.boundingBox();
      const shown = await list.boundingBox();
      expect(shown?.y ?? 0).toBeGreaterThan(box?.y ?? 0);
      await field.press("Enter");
      await expect(field).toHaveValue("Ask @Asha Rao ");
      await expect(prompt.locator("[data-slot=ai-prompt-input-mention]").first()).toBeVisible();
      await field.press("Backspace");
      await expect(field).toHaveValue("Ask ");
    });
  }

  test("opens the model menu and the context window from the toolbar", async ({ page }) => {
    const prompt = await openBlock(page, "ai-prompt-input");
    await prompt.getByRole("button", { name: /^Model:/ }).click();
    await expect(page.getByRole("menu")).toContainText("How hard it thinks");
    await page.keyboard.press("Escape");
    await prompt.getByRole("button", { name: "62% of context used" }).click();
    await expect(page.getByText("124k of 200k tokens")).toBeVisible();
  });

  test("keeps the level ring still with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const prompt = await openBlock(page, "ai-prompt-input");
    await prompt.getByRole("button", { name: "Dictate" }).click();
    const ring = prompt.locator("[data-slot=ai-prompt-input-level]");
    await expect(ring).toBeVisible();
    expect(await ring.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
  });
});
