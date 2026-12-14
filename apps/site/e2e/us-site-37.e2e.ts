import { expect, type Page, test } from "@playwright/test";
import { openSearch, searchDialog, searchField } from "./support/search";

const kolamTiles = (page: Page) =>
  searchDialog(page).getByRole("listbox", { name: "Works in every pack" }).getByRole("option");
const packTiles = (page: Page, pack = "Lucide") =>
  searchDialog(page)
    .getByRole("listbox", { name: `More in ${pack}` })
    .getByRole("option");

const activeTile = async (page: Page) => {
  const id = await searchField(page).getAttribute("aria-activedescendant");
  return page.locator(`[id="${id}"]`).getAttribute("aria-label");
};

test.describe("US-SITE-37 Search a whole icon pack from the dialog", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("shows the Kolam icons at once, then the pack, eight to a row", async ({ page }) => {
    const dialog = await openSearch(page);
    await searchField(page).fill("icon:arrow");
    await expect(dialog.getByText(/^Works in every pack · \d+$/)).toBeVisible();
    await expect(kolamTiles(page).first()).toBeVisible();
    await expect(kolamTiles(page)).toHaveCount(4);
    await expect(packTiles(page).first()).toBeVisible({ timeout: 15_000 });
    await expect(dialog.getByText(/^More in Lucide · \d+$/)).toBeVisible();
    // Eight to a row: the ninth tile starts the second row.
    const tops = await packTiles(page).evaluateAll((tiles) =>
      tiles.slice(0, 9).map((tile) => Math.round(tile.getBoundingClientRect().top)),
    );
    expect(new Set(tops.slice(0, 8)).size).toBe(1);
    expect(tops[8]).toBeGreaterThan(tops[0] ?? 0);
  });

  test("puts the pack last chosen on /icons in the Pack picker, Lucide by default", async ({
    page,
  }) => {
    await page.goto("/icons");
    await page.getByRole("combobox", { name: "Pack" }).click();
    await page.getByRole("option", { name: "Phosphor" }).click();
    await expect(page).toHaveURL(/pack=phosphor/);
    const dialog = await openSearch(page, "/docs");
    await searchField(page).fill("icon:arrow");
    await expect(dialog.getByRole("combobox", { name: "Pack" })).toHaveText(/Phosphor/);
    await expect(packTiles(page, "Phosphor").first()).toBeVisible({ timeout: 30_000 });
    // The picker switches the pack.
    await dialog.getByRole("combobox", { name: "Pack" }).click();
    await page.getByRole("option", { name: "Lucide (default)" }).click();
    await expect(packTiles(page).first()).toBeVisible({ timeout: 30_000 });
  });

  test("says the set is loading, with placeholder tiles, and stays responsive", async ({
    page,
  }) => {
    const dialog = await openSearch(page);
    // Holds back the pack's code, so the loading state stays long enough to see.
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/_next/static/chunks/**", async (route) => {
      await held;
      await route.continue();
    });
    await searchField(page).fill("icon:arrow");
    await expect(dialog.getByText(/^Loading the Lucide set · [\d,]+ icons$/)).toBeVisible();
    await expect(kolamTiles(page)).toHaveCount(4);
    const placeholder = await dialog.locator("[aria-busy=true] .grid > div").first().boundingBox();
    // Typing still works while the pack loads.
    await page.keyboard.type("-r");
    await expect(searchField(page)).toHaveValue("arrow-r");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    release();
    await expect(packTiles(page).first()).toBeVisible({ timeout: 15_000 });
    const first = await packTiles(page).first().boundingBox();
    expect(first?.y).toBeCloseTo(placeholder?.y ?? 0, 0);
    expect(first?.height).toBeCloseTo(placeholder?.height ?? 0, 0);
  });

  test("offers to try again when the pack fails to load", async ({ page }) => {
    const dialog = await openSearch(page);
    await page.route("**/_next/static/chunks/**", (route) => route.abort());
    await searchField(page).fill("icon:arrow");
    await expect(dialog.getByText("Couldn't load Lucide.")).toBeVisible({ timeout: 15_000 });
    await page.unroute("**/_next/static/chunks/**");
    await dialog.getByRole("button", { name: "Try again" }).click();
    await expect(packTiles(page).first()).toBeVisible({ timeout: 15_000 });
  });

  test("moves through the grid with the arrow keys and opens the icon in Icons", async ({
    page,
  }) => {
    await openSearch(page);
    await searchField(page).fill("icon:arrow");
    await expect(packTiles(page).first()).toBeVisible({ timeout: 15_000 });
    const first = await activeTile(page);
    await page.keyboard.press("ArrowRight");
    const second = await activeTile(page);
    expect(second).not.toBe(first);
    await page.keyboard.press("ArrowLeft");
    expect(await activeTile(page)).toBe(first);
    // ↓ from the Kolam row lands in the pack's first row; ↓ again moves a whole row (8).
    await page.keyboard.press("ArrowDown");
    const packFirst = await packTiles(page).first().getAttribute("aria-label");
    expect(await activeTile(page)).toBe(packFirst);
    await page.keyboard.press("ArrowDown");
    expect(await activeTile(page)).toBe(await packTiles(page).nth(8).getAttribute("aria-label"));
    await page.keyboard.press("ArrowUp");
    expect(await activeTile(page)).toBe(packFirst);
    // A pack-only icon opens with its pack.
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`/icons\\?icon=${packFirst}(&pack=lucide)?$`));

    await openSearch(page);
    await searchField(page).fill("icon:arrow");
    await expect(kolamTiles(page).first()).toBeVisible();
    const kolam = await kolamTiles(page).first().getAttribute("aria-label");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`/icons\\?icon=${kolam}$`));
  });
});
