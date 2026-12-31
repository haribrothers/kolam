import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "./support/test";

const url = "/blocks/hero-sections/hero-02";
const source = (name: string, file: string) =>
  readFile(new URL(`../public/r-staging/${name}.json`, import.meta.url), "utf8").then((text) => {
    const item = JSON.parse(text) as { files: { path: string; content: string }[] };
    return item.files.find((entry) => entry.path === file)?.content ?? "";
  });

const view = (page: Page, name: string) =>
  page.getByRole("radiogroup", { name: "View" }).getByRole("radio", { name });
const file = (page: Page, name: string) => page.getByRole("tab", { name });
const pre = (page: Page) => page.locator("[data-slot=block-stage] pre");

/** A click before the page is interactive does nothing, so it is repeated until it takes. */
async function pickView(page: Page, name: string) {
  await expect(async () => {
    await view(page, name).click();
    await expect(view(page, name)).toBeChecked({ timeout: 500 });
  }).toPass();
}

test.describe("US-BLK-08 Read and copy a block's code", () => {
  test("shows the files beside the open one, highlighted, with line numbers", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(url);
    await expect(view(page, "Preview")).toBeChecked();
    await pickView(page, "Code");
    await expect(page).toHaveURL(`${url}?view=code`);
    await expect(page.getByRole("tab")).toHaveText(["hero-02.tsx", "sample-data.ts"]);
    await expect(file(page, "hero-02.tsx")).toHaveAttribute("aria-selected", "true");
    const list = await file(page, "hero-02.tsx").boundingBox();
    const code = await pre(page).boundingBox();
    expect((list?.x ?? 0) + (list?.width ?? 0)).toBeLessThanOrEqual(code?.x ?? 0);
    await expect(pre(page)).toContainText("export function Hero02");
    await expect(pre(page).locator("[data-line='12'] > span").first()).toHaveText("12");
    // Coloured in more than one token colour once the grammar is in.
    await expect
      .poll(() =>
        pre(page)
          .locator("[data-slot=code-block-text] > span")
          .evaluateAll((spans) => new Set(spans.map((span) => getComputedStyle(span).color)).size),
      )
      .toBeGreaterThan(3);
    await file(page, "sample-data.ts").click();
    // The file left behind may stay a moment while it fades out.
    await expect(
      page.getByRole("tabpanel", { name: "sample-data.ts" }).locator("pre"),
    ).toContainText("export const lumen");
  });

  test("copies the open file and says Copied for 2 s", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(`${url}?view=code`);
    // The file left behind may stay a moment while it fades out, so its button isn't the one meant.
    const button = (name: string) =>
      page.getByRole("tabpanel", { name }).locator("[data-slot=code-block-copy]");
    const copy = button("sample-data.ts");
    for (const name of ["hero-02.tsx", "sample-data.ts"]) {
      const copy = button(name);
      await file(page, name).click();
      await expect(copy).toHaveText("Copy code");
      await copy.click();
      await expect(copy).toHaveText("Copied");
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        await source("hero-02", name),
      );
    }
    await page.waitForTimeout(1500);
    await expect(copy).toHaveText("Copied");
    await expect(copy).toHaveText("Copy code", { timeout: 1500 });
  });

  test("comes back to the preview with the same device and theme", async ({ page }) => {
    await page.goto(`${url}?device=phone`);
    const frame = page.locator("[data-slot=block-stage] iframe");
    const main = page.frameLocator("[data-slot=block-stage] iframe").getByRole("main");
    const theme = page.getByRole("combobox", { name: "Preview theme" });
    await expect(main).toBeVisible();
    await expect(async () => {
      await theme.click({ timeout: 1000 });
      await page.getByRole("option", { name: "Neel Dark" }).click({ timeout: 1000 });
    }).toPass();
    await expect(main).toHaveAttribute("data-mode", "dark");
    // The size only: the page may scroll between the two.
    const size = async () => {
      const box = await frame.boundingBox();
      return box && { width: box.width, height: box.height };
    };
    const before = await size();
    await pickView(page, "Code");
    await expect(frame).toBeHidden();
    // What only changes the preview can't be reached over the code.
    await expect(theme).toBeHidden();
    await expect(page.getByRole("button", { name: "Phone", exact: true })).toBeHidden();
    await expect(page).toHaveURL(`${url}?device=phone&view=code`);
    await pickView(page, "Preview");
    await expect(page).toHaveURL(`${url}?device=phone`);
    await expect(theme).toHaveText("Neel Dark");
    await expect(page.getByRole("button", { name: "Phone", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect.poll(size).toEqual(before);
    await expect(main).toHaveAttribute("data-mode", "dark");
  });

  test("opens on the code for ?view=code, and Preview removes it", async ({ page }) => {
    await page.goto(`${url}?view=code`);
    await expect(view(page, "Code")).toBeChecked();
    await expect(pre(page)).toBeVisible();
    await pickView(page, "Preview");
    await expect(page).toHaveURL(url);
    await expect(
      page.frameLocator("[data-slot=block-stage] iframe").getByRole("main"),
    ).toBeVisible();
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`keeps the code dark, in the code tokens at 4.5:1, in ${scheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(`${url}?view=code`);
      const coloured = pre(page).locator("[data-slot=code-block-text] > span");
      await expect(coloured.first()).toBeAttached();
      const { surface, worst, strays } = await pre(page).evaluate((element) => {
        const canvas = document.createElement("canvas").getContext("2d", {
          willReadFrequently: true,
        }) as CanvasRenderingContext2D;
        const rgb = (colour: string) => {
          canvas.fillStyle = colour;
          canvas.fillRect(0, 0, 1, 1);
          return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
        };
        const light = (colour: string) =>
          rgb(colour)
            .map((part) => part / 255)
            .map((part) => (part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4))
            .reduce((sum, part, i) => sum + part * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0);
        const ground = getComputedStyle(
          element.closest("[data-slot=code-block]") as Element,
        ).backgroundColor;
        const tokens = [
          "text",
          "comment",
          "keyword",
          "string",
          "number",
          "function",
          "punctuation",
        ].map((name) => {
          const probe = document.createElement("i");
          probe.style.color = `var(--code-${name})`;
          element.append(probe);
          const { color } = getComputedStyle(probe);
          probe.remove();
          return color;
        });
        const used = new Set(
          [...element.querySelectorAll("span")].map((span) => getComputedStyle(span).color),
        );
        const contrast = (colour: string) => (light(colour) + 0.05) / (light(ground) + 0.05);
        return {
          surface: light(ground),
          worst: Math.min(...[...used, ...tokens].map(contrast)),
          strays: [...used].filter((colour) => !tokens.includes(colour)),
        };
      });
      expect(surface).toBeLessThan(0.05);
      expect(worst).toBeGreaterThanOrEqual(4.5);
      expect(strays).toEqual([]);
    });
  }

  test("puts the files above the code on a phone, without scrolling the page sideways", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/blocks/data-tables/data-table-01?view=code");
    await expect(pre(page)).toBeVisible();
    const list = await file(page, "data-table-01.tsx").boundingBox();
    const code = await pre(page).boundingBox();
    expect((list?.y ?? 0) + (list?.height ?? 0)).toBeLessThanOrEqual(code?.y ?? 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });

  test("names the libraries the block is built on", async ({ page }) => {
    await page.goto("/blocks/charts/charts-01");
    const line = page.locator("[data-slot=built-on]");
    await expect(line).toContainText("Built on Recharts 3 (MIT).");
    await expect(line.getByRole("link", { name: /^Recharts/ })).toHaveAttribute(
      "href",
      "https://github.com/recharts/recharts",
    );
  });
});
