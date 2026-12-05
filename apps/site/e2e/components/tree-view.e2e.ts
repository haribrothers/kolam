import { expect, type Page, test } from "@playwright/test";

const files = (page: Page) => page.getByRole("tree", { name: "Files" });
const row = (page: Page, name: string) => files(page).getByRole("treeitem", { name, exact: true });

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-23 TreeView (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/tree-view?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("is a tree with aria-level on every item and aria-expanded on folders", async ({
      page,
    }) => {
      await expect(row(page, "src")).toHaveAttribute("aria-level", "1");
      await expect(row(page, "src")).toHaveAttribute("aria-expanded", "true");
      await expect(row(page, "components")).toHaveAttribute("aria-level", "2");
      await expect(row(page, "button.tsx")).toHaveAttribute("aria-level", "3");
      await expect(row(page, "button.tsx")).not.toHaveAttribute("aria-expanded");
    });

    test("opens a closed folder with Right, and goes to its first child with Right again", async ({
      page,
    }) => {
      const components = row(page, "components");
      await row(page, "button.tsx").focus();
      await page.keyboard.press("ArrowLeft");
      await expect(components).toBeFocused();
      await page.keyboard.press("ArrowLeft");
      await expect(components).toHaveAttribute("aria-expanded", "false");
      await page.keyboard.press("ArrowRight");
      await expect(components).toHaveAttribute("aria-expanded", "true");
      await expect(components).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await expect(row(page, "button.tsx")).toBeFocused();
    });

    test("moves to the parent with Left, and closes an open folder with Left", async ({ page }) => {
      await row(page, "card.tsx").focus();
      await page.keyboard.press("ArrowLeft");
      await expect(row(page, "components")).toBeFocused();
      await page.keyboard.press("ArrowLeft");
      await expect(row(page, "components")).toHaveAttribute("aria-expanded", "false");
      await expect(row(page, "card.tsx")).toHaveCount(0);
      await page.keyboard.press("ArrowLeft");
      await expect(row(page, "src")).toBeFocused();
    });

    test("moves with Up and Down, and one Tab reaches the tree", async ({ page }) => {
      await page.getByRole("heading", { name: "Files" }).click();
      await page.keyboard.press("Tab");
      // The selected row is the tree's Tab stop.
      await expect(row(page, "button.tsx")).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(row(page, "card.tsx")).toBeFocused();
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("ArrowUp");
      await expect(row(page, "components")).toBeFocused();
      await page.keyboard.press("End");
      await expect(row(page, "package.json")).toBeFocused();
      await page.keyboard.press("Home");
      await expect(row(page, "src")).toBeFocused();
    });

    test("opens every sibling folder with *", async ({ page }) => {
      await row(page, "src").focus();
      await page.keyboard.press("*");
      await expect(row(page, "docs")).toHaveAttribute("aria-expanded", "true");
      await expect(row(page, "registry")).toHaveAttribute("aria-expanded", "true");
      await expect(row(page, "intro.mdx")).toBeVisible();
    });

    test('shows "Loading…" under a lazy folder until its children arrive', async ({ page }) => {
      await row(page, "registry").click();
      await expect(row(page, "registry")).toHaveAttribute("aria-busy", "true");
      await expect(files(page).getByText("Loading…")).toBeVisible();
      await expect(row(page, "index.json")).toBeVisible();
      await expect(files(page).getByText("Loading…")).toHaveCount(0);
      await expect(row(page, "index.json")).toHaveAttribute("aria-level", "2");
    });

    test("jumps to the item whose name starts with the typed letters", async ({ page }) => {
      await row(page, "src").focus();
      await page.keyboard.type("d");
      await expect(row(page, "docs")).toBeFocused();
      // Letters typed after a pause start a new search.
      await page.waitForTimeout(600);
      await page.keyboard.type("pa");
      await expect(row(page, "package.json")).toBeFocused();
    });

    test("selects with Enter", async ({ page }) => {
      await row(page, "card.tsx").focus();
      await page.keyboard.press("Enter");
      await expect(row(page, "card.tsx")).toHaveAttribute("aria-selected", "true");
      await expect(row(page, "button.tsx")).toHaveAttribute("aria-selected", "false");
      await expect(page.getByText("Selected: card.tsx")).toBeVisible();
    });

    test("has 28 px rows and indents 16 px per level", async ({ page }) => {
      const box = async (name: string) => {
        const target = row(page, name);
        return target.evaluate((el) => {
          const label = el.lastElementChild as HTMLElement;
          return { height: el.getBoundingClientRect().height, x: label.getBoundingClientRect().x };
        });
      };
      const src = await box("src");
      const components = await box("components");
      const button = await box("button.tsx");
      expect(src.height).toBe(28);
      expect(components.x - src.x).toBe(16);
      expect(button.x - components.x).toBe(16);
    });

    test("ticks a whole folder and shows a partly ticked parent", async ({ page }) => {
      const tree = page.getByRole("tree", { name: "Export" });
      const themes = tree.getByRole("treeitem", { name: "themes" });
      await expect(themes).toHaveAttribute("aria-checked", "mixed");
      await themes.click();
      await expect(themes).toHaveAttribute("aria-checked", "true");
      await expect(page.getByText("Ticked: indigo, themes, saffron, lotus")).toBeVisible();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Space");
      await expect(tree.getByRole("treeitem", { name: "saffron" })).toHaveAttribute(
        "aria-checked",
        "false",
      );
      await expect(themes).toHaveAttribute("aria-checked", "mixed");
    });
  });
}
