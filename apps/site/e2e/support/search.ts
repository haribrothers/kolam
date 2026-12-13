import { expect, type Locator, type Page } from "@playwright/test";

/** The search dialog. */
export const searchDialog = (page: Page) => page.getByRole("dialog", { name: "Search Kolam" });

/** The search field, by its label (the Icons scope adds the Pack select, also a combobox). */
export const searchField = (page: Page) =>
  searchDialog(page).getByRole("combobox", { name: "Search Kolam" });

/** Opens search with ⌘K on `path`, with an empty history unless `keepHistory`. */
export async function openSearch(page: Page, path = "/docs", keepHistory = false) {
  await page.goto(path);
  if (!keepHistory) await page.evaluate(() => localStorage.removeItem("kolam-search-recent"));
  await page.locator("body").press("ControlOrMeta+k");
  await expect(searchDialog(page)).toBeVisible();
  return searchDialog(page);
}

/** Types a query and waits until its results show. */
export async function searchFor(page: Page, query: string): Promise<Locator> {
  const dialog = await openSearch(page);
  await searchField(page).fill(query);
  await expect(dialog.getByRole("option").first()).toHaveAttribute("aria-selected", "true");
  return dialog;
}

/** The headings of the result groups, in order. */
export async function groupNames(dialog: Locator): Promise<string[]> {
  return dialog
    .locator("[role=listbox] [role=group]")
    .evaluateAll((groups) =>
      groups.map((group) =>
        document.getElementById(group.getAttribute("aria-labelledby") ?? "")?.textContent?.trim(),
      ),
    ) as Promise<string[]>;
}
