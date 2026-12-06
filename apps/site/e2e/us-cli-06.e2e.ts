import { expect, type Page, test } from "@playwright/test";
import { captureInitOutputs } from "../scripts/init-output";
import { initRun } from "../src/lib/init-run";

const demo = (page: Page) => page.getByRole("application", { name: "kolam init demo" });
const rail = (page: Page) => page.getByRole("list", { name: "kolam init steps" });
const kolamJson = (page: Page) => page.getByTestId("init-kolam-json");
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
    await expect(steps).toHaveCount(6);
    await expect(steps.nth(0)).toContainText("Check project");
    await expect(steps.nth(0)).toContainText(run.framework);
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Primitives");
    for (const [i, name] of ["Theme", "Icons", "Layout", "AI tools"].entries()) {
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

  test("stacks the Files and kolam.json panels under the terminal below 1024 px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const terminal = await demo(page).boundingBox();
    const files = await page.locator('section[aria-labelledby="kolam-init-files"]').boundingBox();
    expect(files?.y ?? 0).toBeGreaterThan((terminal?.y ?? 0) + (terminal?.height ?? 0));
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
  });
});
