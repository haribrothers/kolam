import { expect, type Page, test } from "@playwright/test";
import { componentExamples, exampleTitle } from "./support/component-examples";

/** Opens one example in the preview route and collects what the page logs as an error. */
async function openExample(page: Page, name: string, slug: string): Promise<string[]> {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.goto(`/preview/${name}?example=${slug}`);
  await expect(page.locator("main[data-ready]")).toBeVisible();
  return errors;
}

for (const { name, slugs } of componentExamples) {
  test.describe(`${name} examples`, () => {
    test("are listed in the example select between Default and All variants", async ({ page }) => {
      await page.goto(`/docs/components/${name}`);
      await page.getByRole("combobox", { name: "Example" }).click();
      await expect(page.getByRole("option")).toHaveText([
        "Default",
        ...slugs.map(exampleTitle),
        "All variants",
      ]);
    });

    for (const slug of slugs) {
      test(`${slug} renders without console errors`, async ({ page }) => {
        const errors = await openExample(page, name, slug);
        // The frame's own heading is hidden; everything else in the landmark is the example.
        const content = page.locator("main > :not(#preview-title)");
        await expect(content.first()).toBeVisible();
        expect(errors).toEqual([]);
      });

      test(`${slug} fits a 390 px phone without scrolling sideways`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        const errors = await openExample(page, name, slug);
        await page.waitForFunction(() =>
          document.getAnimations().every((animation) => animation.playState !== "running"),
        );
        const width = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(width).toBeLessThanOrEqual(390);
        expect(errors).toEqual([]);
      });
    }
  });
}
