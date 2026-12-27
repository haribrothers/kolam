import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { componentNames } from "./items";
import { arrived } from "./support/arrived";

// Axe over every component demo in light, dark and high contrast, with both primitives.
const looks = [
  { name: "light", query: "mode=light" },
  { name: "dark", query: "mode=dark" },
  { name: "high contrast", query: "theme=high-contrast" },
];
const primitives = ["base-ui", "radix"];

for (const item of await componentNames()) {
  for (const look of looks) {
    for (const primitive of primitives) {
      test(`${item} · ${look.name} · ${primitive} has no axe violations`, async ({ page }) => {
        await page.goto(`/preview/${item}?${look.query}&primitives=${primitive}`);
        await expect(page.locator("main[data-ready]")).toBeVisible();
        await arrived(page);
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations).toEqual([]);
      });
    }
  }
}
