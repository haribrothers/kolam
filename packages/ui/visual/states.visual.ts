import { expect, test } from "@playwright/test";
import { componentNames } from "../src/names";
import { looks, primitives } from "./looks";

// One baseline per component and look: the Radix variant must render the same as Base UI.
for (const name of componentNames) {
  for (const look of looks) {
    for (const primitive of primitives) {
      test(`${name} · ${look} · ${primitive}`, async ({ page }) => {
        await page.goto(`/states/${name}?look=${look}&primitives=${primitive}`);
        const states = page.getByTestId("states");
        await expect(states).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await expect(states).toHaveScreenshot(`${name}-${look}.png`);
      });
    }
  }
}
