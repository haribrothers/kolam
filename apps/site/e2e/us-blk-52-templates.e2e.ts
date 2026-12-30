import { readFile } from "node:fs/promises";
import { starterCards, startersShown } from "../src/lib/templates";
import { expect, type Page, test } from "./support/test";

// What the gallery should list, from the registry the tested build serves.
interface Item {
  name: string;
  kind: string;
  title: string;
  meta?: { category?: string };
}
const { items } = JSON.parse(
  await readFile(new URL("../.generated/registry.json", import.meta.url), "utf8"),
) as { items: Item[] };
const templates = items.filter((item) => item.kind === "template");

const starters = startersShown ? starterCards.length : 0;

const cards = (page: Page) => page.locator("[data-template]");
const card = (page: Page, id: string) => page.locator(`[data-template="${id}"]`);
const chip = (page: Page, name: string) =>
  page.getByRole("group", { name: "Category" }).getByRole("button", { name, exact: true });
const columns = (page: Page) =>
  cards(page).evaluateAll(
    (all) => new Set(all.map((el) => Math.round(el.getBoundingClientRect().left))).size,
  );

/**
 * The page sends a gallery of its own first, which looks the same, and swaps in the one that reads the
 * address as it starts. A test that keeps hold of a place on the page waits for that one.
 */
const started = (page: Page) =>
  page.waitForFunction(() => {
    const button = document.querySelector("[data-template] button");
    return Object.keys(button ?? {}).some((key) => key.startsWith("__reactProps"));
  });

test.describe("US-BLK-52 Browse and filter templates", () => {
  test("has the title, the lead with its command in mono, and a drawn card a template", async ({
    page,
  }) => {
    await page.goto("/templates");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Templates");
    const lead = page.getByText(
      "Whole apps and sites, ready to run. Start one with npx kolamui init --template and make it yours.",
    );
    await expect(lead).toBeVisible();
    await expect(lead.locator("code")).toHaveText("npx kolamui init --template");
    await expect(cards(page)).toHaveCount(templates.length + starters);
    for (const wireframe of await page.locator("[data-template] [data-slot=wireframe] use").all()) {
      await expect
        .poll(() => wireframe.evaluate((use) => (use as SVGUseElement).getBBox().width))
        .toBeGreaterThan(0);
    }
    await expect(page.getByText(/^(Free|Pro)$/)).toHaveCount(0);
  });

  test("narrows to a category, and a shared address opens the same", async ({ page }) => {
    const shops = templates.filter((item) => item.meta?.category === "commerce").length;
    await page.goto("/templates");
    // The chips answer once the page is live, so press until the address follows.
    await expect(async () => {
      await chip(page, "Commerce").click();
      await expect(page).toHaveURL("/templates?category=commerce", { timeout: 500 });
    }).toPass();
    await expect(cards(page)).toHaveCount(shops);
    await page.reload();
    await expect(chip(page, "Commerce")).toHaveAttribute("aria-pressed", "true");
    await expect(cards(page)).toHaveCount(shops);
  });

  test("says when nothing matches, and clears the filters", async ({ page }) => {
    await page.goto("/templates?category=consumer");
    await expect(page.getByText("No templates match.")).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(cards(page)).toHaveCount(templates.length + starters);
    await expect(chip(page, "All")).toBeFocused();
    await expect(page).toHaveURL("/templates");
  });

  test("has 4 columns from 1280 px, 2 from 640 px and 1 below, and never scrolls sideways", async ({
    page,
  }) => {
    await page.goto("/templates");
    for (const [width, count] of [
      [1280, 4],
      [1279, 2],
      [640, 2],
      [639, 1],
      [390, 1],
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      await expect.poll(() => columns(page), { message: `at ${width} px` }).toBe(count);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      ).toBeLessThanOrEqual(0);
    }
  });

  test("keeps the header's menus and its search apart at 1024 px", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto("/templates");
    const menu = await page.getByRole("button", { name: "Patterns" }).boundingBox();
    const search = await page
      .getByRole("banner")
      .getByRole("button", { name: "Search" })
      .boundingBox();
    expect((menu?.x ?? 0) + (menu?.width ?? 0)).toBeLessThanOrEqual(search?.x ?? 0);
  });
});

test.describe("US-BLK-53 Copy a template's init command and preview it", () => {
  test("shows the whole command inside its button at every width", async ({ page }) => {
    await page.goto("/templates");
    for (const width of [1280, 1024, 390]) {
      await page.setViewportSize({ width, height: 900 });
      const cut = await page.locator("[data-template] button code").evaluateAll(
        (all) =>
          all.filter((code) => {
            const text = code.getBoundingClientRect();
            const button = (code.closest("button") as HTMLElement).getBoundingClientRect();
            return text.right > button.right || text.bottom > button.bottom;
          }).length,
      );
      expect(cut, `at ${width} px`).toBe(0);
    }
  });

  test("keeps the button's size while it reads Copied", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/templates");
    await started(page);
    const button = card(page, "store").getByRole("button", {
      name: "Copy npx kolamui init -t store",
    });
    // A click would scroll it into view, which moves it.
    await button.scrollIntoViewIfNeeded();
    const before = await button.boundingBox();
    await expect(async () => {
      await button.click();
      await expect(button).toHaveAttribute("data-copied", { timeout: 500 });
    }).toPass();
    expect(await button.boundingBox()).toEqual(before);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "npx kolamui init -t store",
    );
    await expect(button).not.toHaveAttribute("data-copied");
  });

  test("opens the running template in a new tab, with its inner routes working", async ({
    page,
    context,
  }) => {
    await page.goto("/templates");
    const [demo] = await Promise.all([
      context.waitForEvent("page"),
      card(page, "store")
        .getByRole("link", { name: /^Preview/ })
        .click(),
    ]);
    await expect(demo).toHaveURL("/templates/store/preview");
    await demo
      .getByRole("link", { name: /Brass Lota Vase/ })
      .first()
      .click();
    await expect(demo).toHaveURL("/templates/store/preview/products/brass-lota-vase");
    await expect(demo.getByRole("heading", { level: 1 })).toHaveText("Brass Lota Vase");
    await demo.goBack();
    await expect(demo).toHaveURL("/templates/store/preview");
  });
});

test.describe("US-BLK-57 Start from a starter template on GitHub", () => {
  test("shows a starter, its command and its repository only once they are turned on", async ({
    page,
  }) => {
    await page.goto("/templates");
    await started(page);
    await expect(page.getByRole("link", { name: /^Use on GitHub/ })).toHaveCount(starters);
    await expect(page.locator("[data-template] code", { hasText: "git clone" })).toHaveCount(
      starters,
    );
    await expect(chip(page, "Starters")).toHaveCount(startersShown ? 1 : 0);
  });

  test("keeps Use on GitHub in place when the note about a sync appears", async ({ page }) => {
    test.skip(!startersShown, "The starters are not listed yet.");
    let answer = () => {};
    const asked = new Promise<void>((resolve) => {
      answer = resolve;
    });
    await page.route("**/templates/starters.json", async (route) => {
      await asked;
      await route.fulfill({ json: { behind: ["next-app"] } });
    });
    await page.goto("/templates?category=starters");
    await started(page);
    const link = card(page, "next-app").getByRole("link", { name: /^Use on GitHub/ });
    await expect(link).toHaveAttribute("href", "https://github.com/haribrothers/kolam-next-app");
    const before = await link.boundingBox();
    answer();
    await expect(page.getByText("Updating to the latest release.")).toHaveCount(1);
    expect(await link.boundingBox()).toEqual(before);
  });
});
