import { expect, type Page, test } from "@playwright/test";
import { componentNames } from "../src/names";
import { looks, primitives } from "./looks";

async function capture(page: Page, url: string, file: string) {
  await page.goto(url);
  const states = page.getByTestId("states");
  await expect(states).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect(states).toHaveScreenshot(file);
}

// One baseline per component and look: the Radix variant must render the same as Base UI.
for (const name of componentNames) {
  for (const look of looks) {
    for (const primitive of primitives) {
      test(`${name} · ${look} · ${primitive}`, async ({ page }) => {
        await capture(
          page,
          `/states/${name}?look=${look}&primitives=${primitive}`,
          `${name}-${look}.png`,
        );
      });
    }
  }
}

// Every component again right to left, in the light look: mirroring comes from logical classes
// and the direction providers, which don't change between looks, so one look catches it.
for (const name of componentNames) {
  for (const primitive of primitives) {
    test(`${name} · light · rtl · ${primitive}`, async ({ page }) => {
      await capture(
        page,
        `/states/${name}?look=light&dir=rtl&primitives=${primitive}`,
        `${name}-light-rtl.png`,
      );
    });
  }
}
