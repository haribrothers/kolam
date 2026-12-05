import { expect, type Page, test } from "@playwright/test";

// The tiles in the order the showcase draws them.
const themes = ["kolam", "kolam dark", "turmeric", "peacock", "indigo", "high-contrast"];

// Semantic colour tokens the demo's components draw with.
const colourTokens = [
  "--background",
  "--foreground",
  "--surface",
  "--primary",
  "--primary-foreground",
  "--accent",
  "--accent-subtle",
  "--accent-text",
  "--muted",
  "--muted-foreground",
  "--border",
  "--input",
  "--switch-off",
  "--avatar-foreground",
];

// Layout and type: a theme must never change these on any element.
const layoutProperties = [
  "display",
  "position",
  "box-sizing",
  "width",
  "height",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  "border-top-width",
  "border-right-width",
  "border-bottom-width",
  "border-left-width",
  "font-family",
  "font-size",
  "font-weight",
  "line-height",
  "gap",
];

interface Tile {
  /** Tags, attributes and text, with generated ids numbered in order of appearance. */
  markup: string;
  /** Layout properties of every element, in document order. */
  layout: string[][];
  /** Computed colours of every element, in document order. */
  colours: string[];
  /** The colour tokens' computed values on the demo's root. */
  tokens: Record<string, string>;
}

async function readTiles(page: Page): Promise<Tile[]> {
  return page.getByTestId("theme-demo").evaluateAll(
    (roots, [tokenNames, properties]) =>
      roots.map((root) => {
        const elements = [root, ...root.querySelectorAll("*")];
        // Ids come from useId, so they differ per copy; number them so references still compare.
        const ids = elements.map((el) => el.id).filter(Boolean);
        const numbered = (value: string) =>
          ids.reduce((text, id, index) => text.split(id).join(`#id${index}`), value);
        const serialise = (node: Node): string => {
          if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? "").trim();
          if (!(node instanceof Element)) return "";
          const attributes = [...node.attributes]
            .map((attribute) => `${attribute.name}="${numbered(attribute.value)}"`)
            .sort()
            .join(" ");
          const children = [...node.childNodes].map(serialise).filter(Boolean).join("");
          return `<${node.tagName.toLowerCase()} ${attributes}>${children}</${node.tagName.toLowerCase()}>`;
        };
        const style = getComputedStyle(root);
        return {
          markup: serialise(root),
          layout: elements.map((el) => {
            const computed = getComputedStyle(el);
            return properties.map((property) => computed.getPropertyValue(property));
          }),
          colours: elements.map((el) => {
            const computed = getComputedStyle(el);
            return [computed.color, computed.backgroundColor, computed.borderTopColor].join(" ");
          }),
          tokens: Object.fromEntries(
            tokenNames.map((name) => [name, style.getPropertyValue(name).trim()]),
          ),
        };
      }),
    [colourTokens, layoutProperties] as const,
  );
}

/**
 * Where two layouts differ, as "element property: a ≠ b". Lengths may differ by a fraction of a
 * pixel, since grid columns split the row into fractional widths.
 */
function layoutDifferences(a: string[][], b: string[][]): string[] {
  const differences: string[] = [];
  if (a.length !== b.length) return [`${a.length} elements ≠ ${b.length} elements`];
  a.forEach((values, element) => {
    values.forEach((value, index) => {
      const other = b[element]?.[index] ?? "";
      const lengths = [value, other].map((text) => /^(-?[\d.]+)px$/.exec(text)?.[1]);
      const same =
        lengths[0] !== undefined && lengths[1] !== undefined
          ? Math.abs(Number(lengths[0]) - Number(lengths[1])) < 0.5
          : value === other;
      if (!same) differences.push(`${element} ${layoutProperties[index]}: ${value} ≠ ${other}`);
    });
  });
  return differences;
}

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-TOK-05 One block, six themes (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/themes?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
    });

    test("shows the six themes as named tiles with their ids", async ({ page }) => {
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("One block, six themes");
      const names = ["Kolam", "Kolam dark", "Turmeric", "Peacock", "Neel", "High contrast"];
      const labels = ["kolam", "kolam · dark", "turmeric", "peacock", "indigo", "high-contrast"];
      for (const [index, name] of names.entries()) {
        const tile = page.getByRole("region", { name, exact: true });
        await expect(tile.getByRole("heading", { level: 2 })).toHaveText(name);
        await expect(tile.getByText(labels[index] as string, { exact: true })).toBeVisible();
      }
      await expect(page.getByTestId("theme-demo")).toHaveCount(6);
    });

    test("renders identical DOM trees in all six themes", async ({ page }) => {
      const tiles = await readTiles(page);
      expect(tiles).toHaveLength(themes.length);
      const [first, ...rest] = tiles as [Tile, ...Tile[]];
      expect(first.markup).toContain("Vikram Rao");
      for (const [index, tile] of rest.entries()) {
        expect(tile.markup, `${themes[index + 1]} markup`).toBe(first.markup);
        expect(layoutDifferences(first.layout, tile.layout), `${themes[index + 1]} layout`).toEqual(
          [],
        );
      }
    });

    test("differs only in computed token values, and those differ between every pair", async ({
      page,
    }) => {
      const tiles = await readTiles(page);
      for (const tile of tiles) {
        for (const name of colourTokens) expect(tile.tokens[name], name).not.toBe("");
      }
      for (let a = 0; a < tiles.length; a++) {
        for (let b = a + 1; b < tiles.length; b++) {
          const pair = `${themes[a]} and ${themes[b]}`;
          const one = tiles[a] as Tile;
          const other = tiles[b] as Tile;
          expect(one.tokens, `${pair} tokens`).not.toEqual(other.tokens);
          // The token change reaches the drawn colours, not just the variables.
          expect(one.colours, `${pair} colours`).not.toEqual(other.colours);
        }
      }
    });

    test("only the tiles that set data-theme change theme, with no attribute on the demo", async ({
      page,
    }) => {
      const tiles = page.getByTestId("theme-tile");
      await expect(tiles.nth(0)).not.toHaveAttribute("data-theme");
      await expect(tiles.nth(2)).toHaveAttribute("data-theme", "turmeric");
      for (const demo of await page.getByTestId("theme-demo").all()) {
        await expect(demo).not.toHaveAttribute("data-theme");
        await expect(demo).not.toHaveAttribute("data-mode");
      }
      // The page itself stays on kolam light outside the tiles.
      const accent = await page
        .locator("main")
        .evaluate((el) => getComputedStyle(el).getPropertyValue("--accent").trim());
      const kolam = (await readTiles(page))[0]?.tokens["--accent"];
      expect(accent).toBe(kolam);
    });
  });
}
