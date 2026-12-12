import { expect, type Page, test } from "@playwright/test";
import { captureInitOutputs } from "../scripts/init-output";
import { initRun } from "../src/lib/init-run";

const demo = (page: Page) => page.getByRole("application", { name: "kolam init demo" });
const rail = (page: Page) => page.getByRole("list", { name: "kolam init steps" });
const kolamJson = (page: Page) => page.getByTestId("init-kolam-json").locator("pre");
const fileRows = (page: Page) =>
  page.locator('section[aria-labelledby="kolam-init-files"] [data-slot="item"]');

test.describe("US-CLI-06 Try init on the CLI docs page", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/docs/cli/init");
    await expect(page.getByRole("heading", { level: 1, name: "kolam init" })).toBeVisible();
  });

  test("shows what a fresh run of kolam init prints and writes", async ({ page }) => {
    const run = initRun(await captureInitOutputs());
    const steps = rail(page).getByRole("listitem");
    await expect(steps).toHaveCount(7);
    await expect(steps.nth(0)).toContainText("Check project");
    await expect(steps.nth(0)).toContainText(run.framework);
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Primitives");
    for (const [i, name] of ["Theme", "Look", "Icons", "Layout", "AI tools"].entries()) {
      await expect(steps.nth(i + 2)).toContainText(name);
      await expect(steps.nth(i + 2)).toContainText(String(i + 3));
    }
    for (const line of run.checks) await expect(demo(page)).toContainText(line);

    // The Files panel lists what the run wrote, the MCP config included.
    await expect(page.getByTestId("init-files-state")).toHaveText("Will write");
    await expect(fileRows(page)).toHaveCount(run.files.length);
    for (const [i, file] of run.files.entries()) {
      await expect(fileRows(page).nth(i)).toContainText(file.path);
      await expect(fileRows(page).nth(i)).toContainText(file.label);
      await expect(fileRows(page).nth(i)).toContainText(file.status);
    }
    expect(run.files.map((file) => file.path)).toContain(".mcp.json");
    await expect(
      fileRows(page).filter({ hasText: ".mcp.json" }).getByText("Kolam MCP server"),
    ).toBeVisible();

    await page.getByRole("button", { name: /Accept defaults/ }).click();
    expect(JSON.parse((await kolamJson(page).textContent()) ?? "")).toEqual(
      JSON.parse(run.kolamJson),
    );
    const shown = (text: string[]) => text.map((line) => line.trimEnd()).filter(Boolean);
    const result = await page.getByTestId("init-result").locator("> div").allTextContents();
    expect(shown(result)).toEqual(shown(run.after));
  });

  test("answers a prompt from the keyboard", async ({ page }) => {
    await demo(page).focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(kolamJson(page)).toContainText('"primitives": "radix"');
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Theme");
    await expect(demo(page)).toContainText("Radix UI");
    // Escape goes back a step.
    await page.keyboard.press("Escape");
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Primitives");
  });

  test("the Look step offers the five looks and writes the chosen one", async ({ page }) => {
    await demo(page).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Look");
    await expect(demo(page)).toContainText("? Which look should components have?");
    const options = demo(page).getByRole("list", { name: "Which look should components have?" });
    await expect(options.getByRole("listitem")).toHaveText([
      /flat\s*Solid surfaces, quiet borders/,
      /glass\s*Frosted surfaces over colour/,
      /brutal\s*Hard edges, thick outlines/,
      /material\s*Soft depth and filled fields/,
      /enterprise\s*Dense and square, for data-heavy apps/,
    ]);
    await expect(options.locator('li[aria-current="true"]')).toContainText("flat");
    await expect(kolamJson(page)).not.toContainText('"look"');
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Icons");
    await expect(kolamJson(page)).toContainText('"look": "glass"');
  });

  test("Accept defaults finishes every step and Restart starts over", async ({ page }) => {
    const rows = await fileRows(page).count();
    await page.getByRole("button", { name: /Accept defaults/ }).click();
    await expect(rail(page).locator('[aria-current="step"]')).toHaveCount(0);
    await expect(page.locator("[data-written]")).toHaveCount(rows);
    await expect(page.getByTestId("init-files-state")).toHaveText("Written");
    await expect(kolamJson(page)).toContainText('"primitives": "base-ui"');

    await page.getByRole("button", { name: "Restart" }).click();
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Primitives");
    await expect(demo(page).locator('li[aria-current="true"]')).toContainText("Base UI");
    await expect(page.locator("[data-written]")).toHaveCount(0);

    // A partly finished run restarts too.
    await demo(page).focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Restart" }).click();
    await expect(demo(page).locator('li[aria-current="true"]')).toContainText("Base UI");
    await expect(kolamJson(page)).toContainText('"primitives": "base-ui"');
  });

  test("lists the flags, with later ones left out until they ship", async ({ page }) => {
    const flags = page.locator('section[aria-labelledby="kolam-init-flags"]');
    await expect(flags.getByRole("heading", { name: "Flags" })).toBeVisible();
    await expect(flags.getByRole("listitem")).toHaveText([
      "--yesAccept every default",
      "--primitives radixSkip the primitives prompt",
      "--look glassUse the glass look",
      "--layout insetUse the inset layout style",
      "--no-aiSkip AGENTS.md and .mcp.json",
    ]);
    await expect(flags).not.toContainText("--template");
    await expect(flags).not.toContainText("--theme");
    await expect(
      page.getByText(
        "Already set up? init stops and points you to kolam doctor instead of overwriting anything.",
      ),
    ).toBeVisible();
  });

  test("All options opens the kolam.json page", async ({ page }) => {
    await page.getByRole("link", { name: "All options" }).click();
    await expect(page).toHaveURL(/\/docs\/kolam-json$/);
    await expect(page.getByRole("heading", { level: 1, name: "kolam.json" })).toBeVisible();
  });

  test("types nothing out when reduced motion is on", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await demo(page).focus();
    await page.keyboard.press("Enter");
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Theme");
    await expect(page.locator("[data-typing]")).toHaveCount(0);
  });

  const box = async (page: Page, selector: string) => {
    const found = await page.locator(selector).boundingBox();
    if (!found) throw new Error(`${selector} is not shown`);
    return found;
  };
  const panels = {
    rail: 'ol[aria-label="kolam init steps"]:visible',
    flags: 'section[aria-labelledby="kolam-init-flags"]',
    terminal: '[role="application"][aria-label="kolam init demo"]',
    files: 'section[aria-labelledby="kolam-init-files"]',
    json: 'section[aria-labelledby="kolam-init-json"]',
  };

  for (const width of [1024, 1440]) {
    test(`puts the rail and Flags above a full-width terminal at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await expect(page.locator(panels.rail)).toHaveAttribute("data-orientation", "horizontal");
      const rail = await box(page, panels.rail);
      const flags = await box(page, panels.flags);
      const terminal = await box(page, panels.terminal);
      const files = await box(page, panels.files);
      const json = await box(page, panels.json);
      expect(rail.y + rail.height).toBeLessThanOrEqual(flags.y);
      expect(flags.y + flags.height).toBeLessThanOrEqual(terminal.y);
      // The terminal spans the column the panels share; the panels sit side by side under it.
      expect(Math.abs(terminal.x - files.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(terminal.x + terminal.width - (json.x + json.width))).toBeLessThanOrEqual(1);
      expect(files.y).toBeGreaterThan(terminal.y + terminal.height);
      expect(Math.abs(files.y - json.y)).toBeLessThanOrEqual(1);
      expect(json.x).toBeGreaterThan(files.x + files.width);
    });
  }

  test("turns the rail vertical and stacks the panels under the terminal below 1024 px", async ({
    page,
  }) => {
    for (const width of [390, 768, 1023]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(page.locator(panels.rail)).toHaveAttribute("data-orientation", "vertical");
      const rail = await box(page, panels.rail);
      const terminal = await box(page, panels.terminal);
      const files = await box(page, panels.files);
      const json = await box(page, panels.json);
      expect(rail.y + rail.height).toBeLessThanOrEqual(terminal.y);
      expect(files.y).toBeGreaterThan(terminal.y + terminal.height);
      expect(json.y).toBeGreaterThanOrEqual(files.y + files.height);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      ).toBe(true);
    }
  });
});
