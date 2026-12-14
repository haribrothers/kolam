import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Opens the Tables gallery, hydrated, optionally at an example's address; an example the address
 * names is live (its table loaded and hydrated) before this returns.
 */
export async function openTables(page: Page, hash = ""): Promise<void> {
  await page.goto(`/data/tables${hash}`);
  await expect(page.getByRole("heading", { level: 1, name: "Tables" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expect(page.locator("[data-slot=gallery][data-ready]")).toBeAttached({ timeout: 20_000 });
  if (hash) await expect(liveMark(page, hash.slice(1))).toBeAttached({ timeout: 20_000 });
}

/** An example card on the gallery, by its block name. */
export function example(page: Page, name: string): Locator {
  return page.locator(`[data-testid=gallery-example][data-example="${name}"]`);
}

/** An example card's preview panel. */
export function preview(page: Page, name: string): Locator {
  return example(page, name).getByRole("tabpanel");
}

/** The mark a preview gets once its table has loaded and hydrated. */
function liveMark(page: Page, name: string): Locator {
  return example(page, name).locator("[data-slot=lazy-preview][data-live]");
}

/**
 * An example card's preview panel once its table is live: the card is scrolled into view, which
 * loads its table, as it would for someone scrolling down the page.
 */
export async function livePreview(page: Page, name: string): Promise<Locator> {
  await example(page, name).scrollIntoViewIfNeeded();
  await expect(liveMark(page, name)).toBeAttached({ timeout: 20_000 });
  return preview(page, name);
}
