import { expect, type Locator, type Page, test } from "@playwright/test";

/** A box-shadow that draws nothing: none, or only transparent zero shadows. */
const noShadow = /^(none|(rgba\(0, 0, 0, 0\) 0px 0px 0px 0px( inset)?(, )?)+)$/;

const style = (locator: Locator) =>
  locator.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      background: s.backgroundColor,
      borderWidth: s.borderTopWidth,
      borderStyle: s.borderTopStyle,
      borderColor: s.borderTopColor,
      radius: s.borderTopLeftRadius,
      shadow: s.boxShadow,
      padding: s.paddingTop,
    };
  });

/** A token's colour as the browser computes it. */
const tokenColor = (page: Page, token: string) =>
  page.evaluate((name) => {
    const probe = document.createElement("div");
    probe.style.color = `var(${name})`;
    document.querySelector("main")?.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);

test.describe("US-CMP-27 Card", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/card");
    await expect(page.locator("main[data-ready]")).toBeVisible();
  });

  test("is flat: surface, a 1 px border, 12 px corners and no shadow", async ({ page }) => {
    const card = await style(page.getByTestId("plan-solo"));
    expect(card.background).toBe(await tokenColor(page, "--surface"));
    expect(card.borderWidth).toBe("1px");
    expect(card.borderStyle).toBe("solid");
    expect(card.borderColor).toBe(await tokenColor(page, "--border"));
    expect(card.radius).toBe("12px");
    expect(card.shadow).toMatch(noShadow);
  });

  test("with href is one link over the whole card, and its buttons are separate Tab stops", async ({
    page,
  }) => {
    const card = page.getByTestId("plan-studio");
    const link = card.getByRole("link");
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAccessibleName("Studio plan");
    const cardBox = await card.boundingBox();
    const linkBox = await link.boundingBox();
    // The link fills the card inside its 1 px border.
    expect((cardBox?.width ?? 0) - (linkBox?.width ?? 0)).toBeLessThanOrEqual(2);
    expect((cardBox?.height ?? 0) - (linkBox?.height ?? 0)).toBeLessThanOrEqual(2);

    await link.focus();
    await expect(link).toBeFocused();
    expect((await style(link)).shadow).not.toMatch(noShadow);
    await page.keyboard.press("Tab");
    await expect(card.getByRole("button", { name: "Choose" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(card.getByRole("button", { name: "Compare" })).toBeFocused();

    // A click on a button stays with the button; a click elsewhere on the card follows the link.
    await card.getByRole("button", { name: "Compare" }).click();
    await expect(page).not.toHaveURL(/#studio$/);
    // The link lies over the card's text, so a click on the text follows it.
    await card.click({ position: { x: 24, y: 40 } });
    await expect(page).toHaveURL(/#studio$/);
  });

  test("shows a 1.5 px primary ring when selected", async ({ page }) => {
    const card = page.getByTestId("plan-team");
    await expect(card).toHaveAttribute("data-selected", "");
    const { shadow } = await style(card);
    expect(shadow).toContain("0px 0px 0px 1.5px");
    expect(shadow).toContain(await tokenColor(page, "--primary"));
    await page.getByTestId("plan-solo").getByRole("button", { name: "Choose" }).click();
    expect((await style(card)).shadow).toMatch(noShadow);
    expect((await style(page.getByTestId("plan-solo"))).shadow).toContain("1.5px");
  });

  test("sits on the inset ground with 3xl corners and no border in the inset layout style", async ({
    page,
  }) => {
    await page.locator("main").evaluate((main) => {
      main.setAttribute("data-layout-style", "inset");
      main.style.background = "var(--inset-ground)";
    });
    const card = await style(page.getByTestId("plan-solo"));
    expect(card.borderWidth).toBe("0px");
    expect(card.radius).toBe("20px");
    expect(card.shadow).toMatch(noShadow);
    expect(card.background).toBe(await tokenColor(page, "--surface"));
    expect(
      await page.locator("main").evaluate((main) => getComputedStyle(main).backgroundColor),
    ).toBe(await tokenColor(page, "--inset-ground"));
  });

  test("pads 16 px by default, follows the density, and 24 px at lg", async ({ page }) => {
    expect((await style(page.getByTestId("plan-solo"))).padding).toBe("16px");
    expect((await style(page.getByTestId("plan-large"))).padding).toBe("24px");
    await page.locator("main").evaluate((main) => main.setAttribute("data-density", "compact"));
    expect((await style(page.getByTestId("plan-solo"))).padding).toBe("12px");
    await page.locator("main").evaluate((main) => main.setAttribute("data-density", "comfortable"));
    expect((await style(page.getByTestId("plan-solo"))).padding).toBe("24px");
  });
});
