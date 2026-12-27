import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";

// The blocks the gallery holds, from the registry the tested build serves.
interface Item {
  name: string;
  kind: string;
  title: string;
  meta?: { preview?: string; updatedAt?: string };
}
const { items } = JSON.parse(
  await readFile(new URL("../.generated/registry.json", import.meta.url), "utf8"),
) as { items: Item[] };
const blocks = items.filter(
  (item) => item.kind === "block" && item.meta?.preview === `/preview/${item.name}`,
);

const field = (page: Page) => page.getByRole("searchbox", { name: "Search blocks" });
const sort = (page: Page) => page.getByRole("combobox", { name: "Sort by" });
const result = (page: Page, name: string) => page.locator(`[data-block-result="${name}"]`);
const results = (page: Page) =>
  page
    .locator("[data-block-result]")
    .evaluateAll((cards) => cards.map((card) => card.getAttribute("data-block-result")));

/** Opens a page and waits until a key press reaches it. */
async function open(page: Page, path = "/blocks") {
  await page.goto(path);
  await expect(async () => {
    await page.locator("body").press("/");
    await expect(field(page)).toBeFocused({ timeout: 500 });
  }).toPass();
}

test.describe("US-BLK-03 Search and sort blocks", () => {
  test("says how many blocks it searches, and shows blocks instead of categories while typing", async ({
    page,
  }) => {
    await open(page);
    await expect(field(page)).toHaveAttribute("placeholder", `Search ${blocks.length} blocks`);
    await expect(page.locator("[data-category]").first()).toBeVisible();
    await field(page).fill("hero-0");
    await expect(result(page, "hero-01")).toBeVisible();
    await expect(page.locator("[data-category]")).toHaveCount(0);
    await expect(page.getByRole("main").getByRole("status")).toHaveText("2 blocks");
    // By title, and by category.
    await field(page).fill("product shot");
    await expect.poll(() => results(page)).toEqual(["hero-02"]);
    await expect(page.getByRole("main").getByRole("status")).toHaveText("1 block");
    await field(page).fill("data tables");
    await expect.poll(() => results(page)).toEqual(["data-table-01"]);
  });

  test("shows the results within 150 ms of a key press", async ({ page }) => {
    await open(page);
    const elapsed = await page.evaluate(async () => {
      const input = document.querySelector<HTMLInputElement>("input[type=search]");
      if (!input) return Number.POSITIVE_INFINITY;
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      const shown = new Promise<number>((resolve) => {
        const start = performance.now();
        new MutationObserver(() => {
          if (document.querySelector("[data-block-result]")) resolve(performance.now() - start);
        }).observe(document.body, { childList: true, subtree: true });
      });
      setValue?.call(input, "hero");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      return shown;
    });
    expect(elapsed).toBeLessThan(150);
  });

  test("shows each result's id, title, status and wireframe, and opens its page", async ({
    page,
  }) => {
    await open(page);
    await field(page).fill("hero-02");
    const card = result(page, "hero-02");
    const id = card.getByText("hero-02", { exact: true });
    expect(await id.evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Geist Mono");
    await expect(card.getByRole("heading")).toHaveText("Split hero with product shot");
    await expect(card.locator("[data-slot=badge]")).toHaveText("Internal");
    await expect
      .poll(() =>
        card
          .locator("[data-slot=wireframe] use")
          .evaluate((use) => (use as SVGUseElement).getBBox().width),
      )
      .toBeGreaterThan(0);
    await card.getByRole("link").click();
    await expect(page).toHaveURL("/blocks/hero-sections/hero-02");
    // Back shows the same results.
    await page.goBack();
    await expect(field(page)).toHaveValue("hero-02");
    await expect(result(page, "hero-02")).toBeVisible();
  });

  test("says so when nothing matches, and clears the search", async ({ page }) => {
    await open(page);
    await field(page).fill("refnds");
    await expect(page.getByText("No results for “refnds”")).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(field(page)).toHaveValue("");
    await expect(field(page)).toBeFocused();
    await expect(page.locator("[data-category]").first()).toBeVisible();
    await expect(page).toHaveURL("/blocks");
  });

  test("sorts by Newest, then by Name (A–Z), with no Popular", async ({ page }) => {
    await open(page);
    await field(page).fill("0");
    await expect(sort(page)).toHaveText("Newest");
    const byName = (a: Item, b: Item) => a.name.localeCompare(b.name, "en", { numeric: true });
    // "0" finds the numbered blocks; the AI blocks' names have no number.
    const numbered = blocks.filter((block) => `${block.name} ${block.title}`.includes("0"));
    const newest = [...numbered].sort(
      (a, b) => (b.meta?.updatedAt ?? "").localeCompare(a.meta?.updatedAt ?? "") || byName(a, b),
    );
    await expect.poll(() => results(page)).toEqual(newest.map((block) => block.name));
    await sort(page).click();
    await expect(page.getByRole("option")).toHaveText(["Newest", "Name (A–Z)"]);
    await expect(page.getByRole("option", { name: "Newest" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await page.getByRole("option", { name: "Name (A–Z)" }).click();
    await expect
      .poll(() => results(page))
      .toEqual([...numbered].sort(byName).map((block) => block.name));
  });

  test("keeps the search and the order in the address, and the sidebar clears them", async ({
    page,
  }) => {
    await page.goto("/blocks?q=hero&sort=name");
    await expect(field(page)).toHaveValue("hero");
    await expect(sort(page)).toHaveText("Name (A–Z)");
    await expect.poll(() => results(page)).toEqual(["hero-01", "hero-02"]);
    await field(page).click();
    await field(page).pressSequentially("-02");
    await expect(page).toHaveURL("/blocks?q=hero-02&sort=name");
    await expect(field(page)).toHaveValue("hero-02");
    await page
      .getByRole("navigation", { name: "Blocks" })
      .getByRole("link", { name: /^All blocks/ })
      .click();
    await expect(page).toHaveURL("/blocks");
    await expect(field(page)).toHaveValue("");
    await expect(sort(page)).toHaveText("Newest");
  });

  test("goes to the field with / and empties it with Esc", async ({ page }) => {
    await open(page);
    await page.keyboard.type("a/b");
    await expect(field(page)).toHaveValue("a/b");
    await page.keyboard.press("Escape");
    await expect(field(page)).toHaveValue("");
    await expect(field(page)).toBeFocused();
    await expect(page).toHaveURL("/blocks");
    // The cross in the field does the same, and is there only with something to clear.
    const cross = page.getByRole("button", { name: "Clear the field" });
    await expect(cross).toHaveCount(0);
    await page.keyboard.type("hero");
    await cross.click();
    await expect(field(page)).toHaveValue("");
    await expect(field(page)).toBeFocused();
  });
});
