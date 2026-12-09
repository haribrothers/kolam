import {
  controlHeight,
  disabledControl,
  fieldFocus,
  fieldSurface,
  focusRing,
  invalidField,
  touchTarget,
} from "@internal/ui/system/control";
import { expect, test } from "@playwright/test";
import { showPage, style } from "./support/kolam-css";

const controls = `
  <button id="sm" class="${controlHeight.sm} ${touchTarget} ${focusRing}">sm</button>
  <button id="md" class="${controlHeight.md} ${touchTarget} ${focusRing}">md</button>
  <button id="lg" class="${controlHeight.lg} ${touchTarget} ${focusRing}">lg</button>
  <input id="field" aria-label="Field" class="${fieldSurface} ${fieldFocus} ${invalidField}" />
  <input id="bad" aria-label="Bad" aria-invalid="true" class="${fieldSurface} ${fieldFocus} ${invalidField}" />
  <button id="off" disabled class="${disabledControl}">Off</button>
`;

test.describe("the shared control system", () => {
  test("controls are 32, 38 and 44 px at sm, md and lg", async ({ page }) => {
    await showPage(page, controls);
    expect(await style(page, "#sm", "height")).toBe("32px");
    expect(await style(page, "#md", "height")).toBe("38px");
    expect(await style(page, "#lg", "height")).toBe("44px");
  });

  test("keyboard focus shows a 2 px ring with a 2 px gap", async ({ page }) => {
    await showPage(page, controls);
    await page.keyboard.press("Tab");
    expect(await style(page, "#sm", "box-shadow")).toMatch(/0px 0px 0px 2px.*0px 0px 0px 4px/);
  });

  test("text fields show the ring border and halo on focus, and the invalid halo", async ({
    page,
  }) => {
    await showPage(page, controls);
    await page.locator("#field").click();
    // The halo sits in the ring slot of the field's box-shadow list.
    await expect.poll(() => style(page, "#field", "box-shadow")).toContain("inset");
    expect(await style(page, "#bad", "box-shadow")).toContain("0px 0px 0px 3px");
  });

  test("a disabled control is 50 % opacity and takes no pointer", async ({ page }) => {
    await showPage(page, controls);
    expect(await style(page, "#off", "opacity")).toBe("0.5");
    expect(await style(page, "#off", "pointer-events")).toBe("none");
  });
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("every control is at least 44 px tall, even in compact density", async ({ page }) => {
    await showPage(page, `<div data-density="compact">${controls}</div>`);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    for (const id of ["#sm", "#md", "#lg"]) {
      expect(Number.parseFloat(await style(page, id, "height")), id).toBeGreaterThanOrEqual(44);
    }
  });
});
