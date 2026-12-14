import { expect, type Page, test } from "@playwright/test";
import { openSearch, searchDialog, searchField } from "./support/search";

const pictureOf = (page: Page, title: string) =>
  searchDialog(page)
    .getByRole("listbox")
    .getByRole("option", { name: new RegExp(`^${title}\\b`) })
    .first()
    .locator("[data-picture]");

test.describe("US-SITE-38 See a picture of each result", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("draws each kind's picture in the same slot", async ({ page }) => {
    await openSearch(page);
    const field = searchField(page);
    const cases: [query: string, title: string, picture: string][] = [
      ["peacock", "Peacock", "theme"],
      ["glass", "Glass", "look"],
      ["inter", "Inter", "font"],
      ["editorial", "Editorial", "pairing"],
      ["area interactive", "Area", "example"],
      ["colours", "Themes", "page"],
      ["calendar", "calendar", "icon"],
      ["calendar", "Calendar", "letter"],
    ];
    const sizes = new Set<string>();
    for (const [query, title, picture] of cases) {
      await field.fill(query);
      const slot = pictureOf(page, title);
      await expect(slot, `${query} → ${title}`).toHaveAttribute("data-picture", picture);
      const box = await slot.boundingBox();
      // Rounded: the dialog may still be scaling in.
      sizes.add(`${Math.round(box?.width ?? 0)}×${Math.round(box?.height ?? 0)}`);
    }
    // One 32 px slot whatever the kind.
    expect([...sizes]).toEqual(["32×32"]);
  });

  test("loads a font only once its row shows, from the site itself", async ({ page }) => {
    const fonts: string[] = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (/\.(css|woff2?)$/.test(url.pathname) && url.pathname.includes("font"))
        fonts.push(`${url.origin === new URL(page.url()).origin ? "" : url.origin}${url.pathname}`);
    });
    await openSearch(page);
    await searchField(page).fill("calendar");
    await expect(searchDialog(page).getByRole("option").first()).toBeVisible();
    expect(fonts.filter((font) => font.startsWith("/type-fonts/"))).toEqual([]);

    await searchField(page).fill("inter");
    await expect(pictureOf(page, "Inter")).toHaveAttribute("data-picture", "font");
    await expect.poll(() => fonts).toContain("/type-fonts/inter.css");
    // Every font fetched is the site's own, and only for the rows showing.
    expect(fonts.every((font) => font.startsWith("/"))).toBe(true);
    const shown = await searchDialog(page)
      .locator("[data-picture=font], [data-picture=pairing]")
      .count();
    const sheets = new Set(fonts.filter((font) => font.endsWith(".css")));
    expect(sheets.size).toBeLessThanOrEqual(shown);
  });

  test("keeps the slots legible in dark mode", async ({ page }) => {
    const colours = async () => {
      const slot = pictureOf(page, "Calendar");
      await expect(slot).toHaveAttribute("data-picture", "letter");
      return slot.evaluate((element) => {
        const style = getComputedStyle(element);
        return { color: style.color, border: style.borderTopColor };
      });
    };
    await page.emulateMedia({ colorScheme: "light" });
    await openSearch(page);
    await searchField(page).fill("calendar");
    const light = await colours();
    await page.emulateMedia({ colorScheme: "dark" });
    await page.reload();
    await page.locator("body").press("ControlOrMeta+k");
    await searchField(page).fill("calendar");
    const dark = await colours();
    expect(dark.color).not.toBe(light.color);
    expect(dark.border).not.toBe(light.border);
    // The theme tile shows both halves whichever mode the site is in.
    await searchField(page).fill("peacock");
    await expect(pictureOf(page, "Peacock")).toHaveAttribute("style", /linear-gradient/);
  });
});
