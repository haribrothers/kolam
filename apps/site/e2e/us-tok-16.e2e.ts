import { expect, test } from "@playwright/test";
import { openLooksSample } from "./looks-sample";

const ink = "rgb(24, 24, 27)";
// The ink as a pattern, for the end of a shadow list.
const inkPattern = "rgb\\(24, 24, 27\\)";

test.describe("US-TOK-16 Brutal", () => {
  test("buttons get a 2px border, a hard 3px shadow, bold text and the sm radius", async ({
    page,
  }) => {
    const { button, outline } = await openLooksSample(page, { look: "brutal" });
    for (const element of [button, outline]) {
      await expect(element).toHaveCSS("border-top-width", "2px");
      await expect(element).toHaveCSS("box-shadow", new RegExp(`${inkPattern} 3px 3px 0px 0px$`));
      await expect(element).toHaveCSS("font-weight", "700");
      await expect(element).toHaveCSS("border-top-left-radius", "6px");
    }
    await expect(outline).toHaveCSS("border-top-color", ink);
  });

  test("a pressed button moves into its shadow", async ({ page }) => {
    const { pressed } = await openLooksSample(page, { look: "brutal" });
    await expect(pressed).toHaveCSS("transform", "matrix(1, 0, 0, 1, 3, 3)");
    await expect(pressed).toHaveCSS("box-shadow", new RegExp(`${inkPattern} 0px 0px 0px 0px$`));
  });

  test("cards and overlays get bigger hard shadows and 2px borders", async ({ page }) => {
    const { card, dialog, menu } = await openLooksSample(page, { look: "brutal" });
    await expect(card).toHaveCSS("box-shadow", new RegExp(`${inkPattern} 5px 5px 0px 0px$`));
    await expect(card).toHaveCSS("border-top-width", "2px");
    for (const overlay of [dialog, menu]) {
      await expect(overlay).toHaveCSS("box-shadow", new RegExp(`${inkPattern} 6px 6px 0px 0px$`));
      await expect(overlay).toHaveCSS("border-top-width", "2px");
      await expect(overlay).toHaveCSS("border-top-color", ink);
    }
  });

  test("fields get a 2px border and a hard shadow, with the focus ring outside", async ({
    page,
  }) => {
    const { select, focused } = await openLooksSample(page, { look: "brutal" });
    await expect(select).toHaveCSS("border-top-width", "2px");
    await expect(select).toHaveCSS("border-top-color", ink);
    await expect(select).toHaveCSS("box-shadow", new RegExp(`${inkPattern} 2px 2px 0px 0px$`));
    await expect(focused).toHaveCSS("border-top-width", "2px");
    // The focus halo spreads 3px outside the field, before the hard shadow.
    await expect(focused).toHaveCSS(
      "box-shadow",
      /rgba\(224, 80, 42, 0\.22\) 0px 0px 0px 3px, rgb\(24, 24, 27\) 2px 2px 0px 0px$/,
    );
  });

  test("the selected pill tab fills with the text colour", async ({ page }) => {
    const { pillTabs, pillTab } = await openLooksSample(page, { look: "brutal" });
    await expect(pillTabs).toHaveCSS("border-top-width", "2px");
    await expect(pillTab).toHaveCSS("background-color", ink);
    await expect(pillTab).toHaveCSS("color", "rgb(255, 255, 255)");
  });

  test("dark mode draws the hard shadows in the accent", async ({ page }) => {
    const { button, card } = await openLooksSample(page, { look: "brutal", mode: "dark" });
    await expect(button).toHaveCSS("box-shadow", /rgb\(242, 107, 71\) 3px 3px 0px 0px$/);
    await expect(card).toHaveCSS("box-shadow", /rgb\(242, 107, 71\) 5px 5px 0px 0px$/);
  });
});
