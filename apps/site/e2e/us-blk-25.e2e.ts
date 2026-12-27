import { expect, test } from "@playwright/test";
import { contrastOf, openBlock } from "./support/block-preview";

test.describe("US-BLK-25 Sign-up form with password strength", () => {
  test("fills the meter as people type, and keeps its label readable in both modes", async ({
    page,
  }) => {
    for (const mode of ["light", "dark"]) {
      const block = await openBlock(page, "sign-up-01", { width: 390, query: `?mode=${mode}` });
      await block.getByRole("textbox", { name: "Password" }).pressSequentially("Kolam-lotus-9");
      const label = block.getByText("Strong password", { exact: true });
      await expect(label).toBeVisible();
      expect(await contrastOf(label), mode).toBeGreaterThanOrEqual(4.5);
    }
  });
});
