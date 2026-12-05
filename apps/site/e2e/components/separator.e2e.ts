import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-27 Separator (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/separator?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("is a 1 px line, horizontal or vertical", async ({ page }) => {
      const lines = page.locator("[data-slot=separator]");
      const horizontal = await page
        .getByTestId("horizontal")
        .locator("[data-slot=separator]")
        .boundingBox();
      expect(horizontal?.height).toBe(1);
      expect(horizontal?.width).toBeGreaterThan(100);
      const vertical = await lines
        .and(page.locator("[data-orientation=vertical]"))
        .first()
        .boundingBox();
      expect(vertical?.width).toBe(1);
      expect(vertical?.height).toBeGreaterThan(10);
    });

    test("is skipped by assistive tech unless it divides a toolbar", async ({ page }) => {
      const separators = page.getByRole("separator");
      await expect(separators).toHaveCount(1);
      await expect(
        page.getByRole("toolbar", { name: "Text" }).getByRole("separator"),
      ).toHaveAttribute("aria-orientation", "vertical");
    });

    test('puts "or continue with" between two lines', async ({ page }) => {
      const label = page.getByText("or continue with");
      const row = label.locator("..");
      const [before, after] = await row.locator("[aria-hidden=true]").all();
      const labelBox = await label.boundingBox();
      const beforeBox = await before?.boundingBox();
      const afterBox = await after?.boundingBox();
      expect(beforeBox?.height).toBe(1);
      expect((beforeBox?.x ?? 0) + (beforeBox?.width ?? 0)).toBeLessThan(labelBox?.x ?? 0);
      expect(afterBox?.x).toBeGreaterThan((labelBox?.x ?? 0) + (labelBox?.width ?? 0));
    });
  });
}
