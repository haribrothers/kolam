import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { expect, type Page, test } from "@playwright/test";
import { motionPresets } from "../src/presets";

const looks = [
  { name: "light", query: "mode=light" },
  { name: "dark", query: "mode=dark" },
  { name: "high contrast", query: "theme=high-contrast" },
];

const cssPresets = Object.entries(motionPresets)
  .filter(([, info]) => info.engine === "css")
  .map(([name]) => name);

/** Every script the page requests from now on. */
function scripts(page: Page): string[] {
  const urls: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "script") urls.push(new URL(request.url()).pathname);
  });
  return urls;
}

test.describe("US-MOT-01", () => {
  for (const look of looks) {
    test(`duration-base, ease-enter and var(--duration-base) resolve to the tokens (${look.name})`, async ({
      page,
    }) => {
      await page.goto(`/?scene=tokens&${look.query}`);
      for (const id of ["tailwind", "css"]) {
        const timing = await page.getByTestId(id).evaluate((element) => {
          const style = getComputedStyle(element);
          return [style.transitionDuration, style.transitionTimingFunction];
        });
        expect(timing, id).toEqual(["0.2s", "cubic-bezier(0, 0, 0.2, 1)"]);
      }
    });
  }

  test("a page that uses only CSS presets never loads Motion", async ({ page }) => {
    const loaded = scripts(page);
    await page.goto("/?scene=css-presets");
    await expect(page.locator("[data-ready]")).toBeAttached();
    expect(cssPresets.length).toBeGreaterThan(0);
    for (const preset of cssPresets) {
      await expect(page.getByTestId(preset)).toHaveAttribute("data-motion", preset);
    }
    await page.waitForTimeout(500);
    expect(loaded.filter((url) => url.includes("motion-library"))).toEqual([]);
    expect(loaded.every((url) => url.includes("/entry-"))).toBe(true);
  });

  test("Motion is never in the page's own bundle, only in a chunk loaded on demand", async () => {
    const assets = fileURLToPath(new URL("../dist-e2e/assets/", import.meta.url));
    const files = await readdir(assets);
    const entry = files.find((file) => file.startsWith("entry-") && file.endsWith(".js"));
    const library = files.find((file) => file.startsWith("motion-library-"));
    expect(entry).toBeDefined();
    expect(library).toBeDefined();
    const code = await readFile(`${assets}${entry}`, "utf8");
    // The entry refers to the chunk only inside a dynamic import().
    expect(code).toContain(library);
    expect(code).not.toMatch(new RegExp(`(?:from|import)\\s*["']\\./${library}`));
  });

  test("a JavaScript preset loads Motion through a dynamic import when it first mounts", async ({
    page,
  }) => {
    const loaded = scripts(page);
    const library = page.waitForRequest((request) => request.url().includes("motion-library"));
    await page.goto("/?scene=pop");
    await library;
    expect(loaded[0]).toContain("/entry-");
    await expect
      .poll(() => page.getByTestId("pop").evaluate((el) => getComputedStyle(el).opacity))
      .toBe("1");
  });
});
