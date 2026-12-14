import { expect, test } from "@playwright/test";
import { customProperty, openLooksSample, pseudoStyle } from "./looks-sample";

test.describe("US-TOK-17 Material-style", () => {
  test("buttons are pills with an 8% hover and 10% press state layer", async ({ page }) => {
    const { button } = await openLooksSample(page, { look: "material" });
    await expect(button).toHaveCSS("border-top-left-radius", "9999px");
    expect(await customProperty(button, "--state-hover-opacity")).toMatch(/^0?\.08$/);
    expect(await customProperty(button, "--state-press-opacity")).toMatch(/^0?\.1$/);
  });

  test("fields are filled, with a bottom rule and sm top corners", async ({ page }) => {
    const { select } = await openLooksSample(page, { look: "material" });
    await expect(select).toHaveCSS("border-top-width", "0px");
    await expect(select).toHaveCSS("border-bottom-width", "1px");
    await expect(select).toHaveCSS("border-top-left-radius", "6px");
    await expect(select).toHaveCSS("border-bottom-left-radius", "0px");
    await expect(select).not.toHaveCSS("background-color", "rgb(255, 255, 255)");
  });

  test("focus and invalid draw a 2px inset line at the bottom", async ({ page }) => {
    const { focused, invalid } = await openLooksSample(page, { look: "material" });
    await expect(focused).toHaveCSS("box-shadow", /rgb\(224, 80, 42\) 0px -2px 0px 0px inset/);
    await expect(invalid).toHaveCSS("box-shadow", /rgb\(180, 35, 24\) 0px -2px 0px 0px inset/);
  });

  test("cards have no border and the xl radius", async ({ page }) => {
    const { card } = await openLooksSample(page, { look: "material" });
    await expect(card).toHaveCSS("border-top-width", "0px");
    await expect(card).toHaveCSS("border-top-left-radius", "12px");
  });

  test("dialogs have 28px corners, menus the sm radius and a two-part shadow", async ({ page }) => {
    const { dialog, menu } = await openLooksSample(page, { look: "material" });
    await expect(dialog).toHaveCSS("border-top-left-radius", "28px");
    await expect(menu).toHaveCSS("border-top-left-radius", "6px");
    for (const overlay of [dialog, menu]) {
      await expect(overlay).toHaveCSS("border-top-width", "0px");
      await expect(overlay).toHaveCSS(
        "box-shadow",
        /rgba\(0, 0, 0, 0\.3\) 0px 1px 3px 0px, rgba\(0, 0, 0, 0\.15\) 0px 4px 8px 3px$/,
      );
    }
  });

  test("the tab indicator is 3px in the primary colour", async ({ page }) => {
    const { underlineTab, button } = await openLooksSample(page, { look: "material" });
    const primary = await button.evaluate((node) => getComputedStyle(node).backgroundColor);
    await expect.poll(() => pseudoStyle(underlineTab, "::after", "height")).toBe("3px");
    expect(await pseudoStyle(underlineTab, "::after", "background-color")).toBe(primary);
  });

  test("with radius none, everything is square", async ({ page }) => {
    const { button, dialog, card } = await openLooksSample(page, {
      look: "material",
      radius: "none",
    });
    for (const element of [button, dialog, card]) {
      await expect(element).toHaveCSS("border-top-left-radius", "0px");
    }
  });
});
