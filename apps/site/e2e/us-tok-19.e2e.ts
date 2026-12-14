import { expect, type Page, test } from "@playwright/test";
import { backgroundAlpha, openLooksSample, pageGround } from "./looks-sample";

/** Glass's see-through surfaces are solid: no alpha, no blur and no colourful page. */
async function expectSolidGlass(page: Page, sample: Awaited<ReturnType<typeof openLooksSample>>) {
  for (const surface of [sample.dialog, sample.menu, sample.card, sample.select, sample.outline]) {
    await expect(surface).toHaveCSS("backdrop-filter", "none");
    await expect.poll(() => backgroundAlpha(surface)).toBe(1);
  }
  await expect.poll(() => pageGround(page)).toBe("none");
}

test.describe("US-TOK-19 High contrast and reduced transparency", () => {
  test("the high-contrast theme draws Glass solid", async ({ page }) => {
    const sample = await openLooksSample(page, { look: "glass", theme: "high-contrast" });
    await expectSolidGlass(page, sample);
    // The look's shape stays: buttons are still pills.
    await expect(sample.button).toHaveCSS("border-top-left-radius", "9999px");
  });

  test("a dark section in high contrast stays solid", async ({ page }) => {
    const sample = await openLooksSample(page, {
      look: "glass",
      theme: "high-contrast",
      mode: "dark",
    });
    await expectSolidGlass(page, sample);
  });

  test('data-transparency="reduce" draws Glass solid, and removing it brings the glass back', async ({
    page,
  }) => {
    const sample = await openLooksSample(page, { look: "glass", transparency: "reduce" });
    await expectSolidGlass(page, sample);
    await page.evaluate(() => document.documentElement.removeAttribute("data-transparency"));
    await expect(sample.dialog).toHaveCSS("backdrop-filter", "blur(28px) saturate(1.8)");
    await page.evaluate(() => document.documentElement.setAttribute("data-transparency", "reduce"));
    await expect(sample.dialog).toHaveCSS("backdrop-filter", "none");
  });

  test("prefers-contrast: more draws Glass solid", async ({ page }) => {
    await page.emulateMedia({ contrast: "more" });
    const sample = await openLooksSample(page, { look: "glass" });
    await expectSolidGlass(page, sample);
  });

  test("prefers-reduced-transparency: reduce draws Glass solid", async ({ page }) => {
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
    });
    const sample = await openLooksSample(page, { look: "glass" });
    await expectSolidGlass(page, sample);
  });

  test("high contrast keeps Brutal's borders and shadows", async ({ page }) => {
    const { button, card } = await openLooksSample(page, {
      look: "brutal",
      theme: "high-contrast",
    });
    await expect(button).toHaveCSS("border-top-width", "2px");
    await expect(card).toHaveCSS("box-shadow", /5px 5px 0px 0px$/);
  });
});
