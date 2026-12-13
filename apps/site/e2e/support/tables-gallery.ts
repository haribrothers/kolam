import { expect, type Locator, type Page } from "@playwright/test";

/** Opens the Tables gallery, hydrated, optionally at an example's address. */
export async function openTables(page: Page, hash = ""): Promise<void> {
  await page.goto(`/data/tables${hash}`);
  await expect(page.getByRole("heading", { level: 1, name: "Tables" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  // Sixteen live tables take a moment to hydrate after the network settles.
  await expect(page.locator("[data-slot=gallery][data-ready]")).toBeAttached({ timeout: 20_000 });
}

/** An example card on the gallery, by its block name. */
export function example(page: Page, name: string): Locator {
  return page.locator(`[data-testid=gallery-example][data-example="${name}"]`);
}

/** An example card's live preview. */
export function preview(page: Page, name: string): Locator {
  return example(page, name).getByRole("tabpanel");
}
