import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Axe over the Motion page's schemes and moments, after a scheme has played, in light and dark.

for (const scheme of ["light", "dark"] as const) {
  test(`the motion schemes and moments have no axe violations after Play · ${scheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/docs/motion");
    await page.getByRole("button", { name: "Play expressive" }).click();
    await expect(page.getByTestId("scheme-caption")).toContainText("expressive · dialog");
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
}
