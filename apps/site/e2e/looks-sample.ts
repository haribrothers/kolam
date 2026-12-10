import { expect, type Locator, type Page } from "@playwright/test";

/** Opens the looks sample screen with these query values, such as `{ look: "glass" }`. */
export async function openLooksSample(page: Page, query: Record<string, string>) {
  await page.goto(`/preview/looks-sample?${new URLSearchParams(query)}`);
  await expect(page.locator("main[data-ready]")).toBeVisible();
  return {
    button: page.locator("[data-sample=button]"),
    outline: page.locator("[data-sample=outline]"),
    pressed: page.locator("[data-sample=pressed]"),
    focused: page.locator("[data-sample=focused]"),
    invalid: page.locator("[data-sample=invalid]"),
    select: page.locator("[data-slot=select-trigger]"),
    card: page.locator("[data-sample=card]"),
    pillTabs: page.locator("[data-sample=pill-tabs]"),
    pillTab: page.locator("[data-sample=pill-tabs] [aria-selected=true]"),
    underlineTab: page.locator("[data-sample=underline-tabs] [aria-selected=true]"),
    dialog: page.locator("[data-slot=dialog-content]"),
    menu: page.locator("[data-slot=dropdown-menu-popup]"),
    chrome: page.locator("[data-sample=chrome]"),
    /** The floating toolbar over a picture with no hint, and over one with each hint. */
    float: {
      none: page.locator("[data-sample=backdrop-no-hint] [data-float]"),
      dark: page.locator("[data-sample=backdrop-night-bus] [data-float]"),
      light: page.locator("[data-sample=backdrop-plain] [data-float]"),
      busy: page.locator("[data-sample=backdrop-block-print] [data-float]"),
    },
  };
}

/** A computed style of an element's pseudo-element, such as the underline tab's indicator. */
export function pseudoStyle(locator: Locator, pseudo: string, property: string) {
  return locator.evaluate(
    (element, [which, name]) => getComputedStyle(element, which).getPropertyValue(name as string),
    [pseudo, property] as const,
  );
}

/** A custom property's value on an element. */
export function customProperty(locator: Locator, name: string) {
  return locator.evaluate(
    (element, property) => getComputedStyle(element).getPropertyValue(property).trim(),
    name,
  );
}

/** The alpha of a computed colour: 1 for rgb() and opaque colours. */
export function alphaOf(colour: string): number {
  const slash = /\/\s*([\d.]+)\)$/.exec(colour);
  if (slash) return Number(slash[1]);
  const rgba = /^rgba\([^)]*,\s*([\d.]+)\)$/.exec(colour);
  return rgba ? Number(rgba[1]) : 1;
}

/** The alpha of an element's computed background colour. */
export async function backgroundAlpha(locator: Locator): Promise<number> {
  return alphaOf(await locator.evaluate((node) => getComputedStyle(node).backgroundColor));
}

/** The page's ground: the body's background image. */
export function pageGround(page: Page) {
  return page.evaluate(() => getComputedStyle(document.body).backgroundImage);
}
