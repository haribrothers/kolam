import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/** Every card scrolled past once so its chart has drawn, then back to the top, held still. */
async function drawn(page: Page) {
  await expect(page.getByRole("heading", { level: 1, name: "Charts" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 700) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => animation.playState !== "running"),
  );
}

for (const scheme of ["light", "dark"] as const) {
  for (const width of [1440, 390]) {
    test(`the Charts page has no axe violations · ${scheme} · ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await page.goto("/data/charts");
      await drawn(page);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    });
  }
}

test("a card in table view, a marked radar axis and a copied command have no axe violations", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/data/charts#chart-radar-default");
  await drawn(page);
  const radar = page.locator("#chart-radar-default");
  await radar.scrollIntoViewIfNeeded();
  await radar.getByRole("img").first().focus();
  await page.keyboard.press("ArrowRight");
  await radar.getByRole("button", { name: /^Copy the command/ }).click();
  await expect(radar.getByRole("status").first()).toHaveText("Copied the command");
  const bar = page.locator("#chart-bar-default");
  await bar.scrollIntoViewIfNeeded();
  await bar.getByRole("button", { name: /options/ }).click();
  await page.getByRole("menuitem", { name: "Show as table" }).click();
  await expect(bar.getByRole("table")).toBeVisible();
  // The copied tooltip has closed again.
  await page.mouse.move(0, 0);
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  // The cards that changed, so the menu and tooltip portals left behind once closed stay out of it.
  const scan = new AxeBuilder({ page })
    .include("#chart-radar-default")
    .include("#chart-bar-default");
  expect((await scan.analyze()).violations).toEqual([]);
});
