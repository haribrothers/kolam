import { expect, test } from "@playwright/test";
import { openLooksSample, pseudoStyle } from "./looks-sample";

test.describe("US-TOK-18 Enterprise-sharp", () => {
  test("buttons use the regular weight", async ({ page }) => {
    const { button, outline } = await openLooksSample(page, { look: "enterprise" });
    await expect(button).toHaveCSS("font-weight", "400");
    await expect(outline).toHaveCSS("font-weight", "400");
  });

  test("fields are muted with a bottom rule and an inset 2px focus ring", async ({ page }) => {
    const { select, focused, invalid } = await openLooksSample(page, { look: "enterprise" });
    await expect(select).toHaveCSS("background-color", "rgb(244, 244, 242)");
    await expect(select).toHaveCSS("border-top-width", "0px");
    await expect(select).toHaveCSS("border-bottom-width", "1px");
    await expect(focused).toHaveCSS("box-shadow", /rgb\(224, 80, 42\) 0px 0px 0px 2px inset/);
    await expect(invalid).toHaveCSS("box-shadow", /rgb\(180, 35, 24\) 0px 0px 0px 2px inset/);
  });

  test("menus and dialogs have no border and a small shadow", async ({ page }) => {
    const { dialog, menu } = await openLooksSample(page, { look: "enterprise" });
    for (const overlay of [dialog, menu]) {
      await expect(overlay).toHaveCSS("border-top-width", "0px");
      await expect(overlay).toHaveCSS("box-shadow", /rgba\(0, 0, 0, 0\.3\) 0px 2px 6px 0px$/);
    }
  });

  test("cards sit on the second surface", async ({ page }) => {
    const { card } = await openLooksSample(page, { look: "enterprise" });
    await expect(card).toHaveCSS("background-color", "rgb(250, 250, 249)");
  });

  test("the tab indicator is 3px", async ({ page }) => {
    const { underlineTab } = await openLooksSample(page, { look: "enterprise" });
    await expect.poll(() => pseudoStyle(underlineTab, "::after", "height")).toBe("3px");
  });

  test("corners follow the radius: 8px at md and square at none", async ({ page }) => {
    const sample = await openLooksSample(page, { look: "enterprise" });
    await expect(sample.button).toHaveCSS("border-top-left-radius", "8px");
    const square = await openLooksSample(page, { look: "enterprise", radius: "none" });
    for (const element of [square.button, square.select, square.card, square.dialog]) {
      await expect(element).toHaveCSS("border-top-left-radius", "0px");
    }
  });
});
