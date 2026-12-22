import { expect, type Page, test } from "@playwright/test";
import { componentNames } from "../src/names";
import { looks, primitives } from "./looks";

async function capture(page: Page, url: string, file: string) {
  // What follows the time of day looks the same whenever this runs.
  await page.clock.setFixedTime("2026-12-19T09:30:00Z");
  await page.goto(url);
  const states = page.getByTestId("states");
  await expect(states).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  // A background draws once it has been on screen, so a page taller than the window is scrolled to
  // its end and back first.
  const tall = await page.evaluate(async () => {
    const page = document.documentElement;
    if (page.scrollHeight <= window.innerHeight) return false;
    const frames = async () => {
      for (let i = 0; i < 3; i++) await new Promise((done) => requestAnimationFrame(done));
    };
    for (let y = 0; y < page.scrollHeight; y += window.innerHeight / 2) {
      window.scrollTo(0, y);
      await frames();
    }
    window.scrollTo(0, 0);
    await frames();
    return true;
  });
  // What has just come on screen may still be loading the code that draws it.
  if (tall) await page.waitForLoadState("networkidle");
  // A canvas keeps the browser's own 300 by 150 until its first drawing fits it to its box,
  // and one a look turns off is never drawn.
  await page.waitForFunction(() =>
    [...document.querySelectorAll("canvas")].every(
      (canvas) => !canvas.checkVisibility() || canvas.width !== 300 || canvas.height !== 150,
    ),
  );
  // A canvas that writes asks for its font only when it first draws, then draws again with it.
  await page.evaluate(async () => {
    await new Promise((done) => requestAnimationFrame(done));
    await document.fonts.ready;
  });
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
