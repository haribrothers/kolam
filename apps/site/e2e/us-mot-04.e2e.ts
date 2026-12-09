import AxeBuilder from "@axe-core/playwright";
import { motionPresets } from "@kolamui/motion";
import { tokens } from "@kolamui/tokens";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { motionTokenRows } from "../src/lib/motion-docs";

async function open(page: Page) {
  await page.goto("/docs/motion");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Motion");
}

const tile = (page: Page, preset: string) => page.getByRole("button", { name: `Play ${preset}` });

/** The animation the tile's shape is playing, or null when it sits still. */
function playing(button: Locator) {
  return button.evaluate((element) => {
    const shape = element.querySelector<HTMLElement>("[data-playing]");
    if (!shape) return null;
    const style = getComputedStyle(shape);
    const path = shape.querySelector("path");
    return {
      name: style.animationName,
      duration: style.animationDuration,
      path: path ? getComputedStyle(path).animationName : null,
    };
  });
}

test.describe("US-MOT-04", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows the intro, the install command with a copy button and the four principles", async ({
    page,
  }) => {
    await open(page);
    await expect(page.getByText("gives every component the same timing and feel")).toBeVisible();
    const install = page.locator("[data-slot=docs-code-block]").filter({
      hasText: "npx kolamui add motion",
    });
    await expect(install).toBeVisible();
    await expect(install.getByRole("button", { name: /copy/i })).toBeVisible();
    const principles = page.getByRole("heading", { name: "Principles" });
    await expect(principles).toBeVisible();
    for (const title of [
      "Show what changed",
      "Quick by default",
      "Interruptible",
      "Respects reduced motion",
    ]) {
      await expect(page.getByText(title, { exact: true })).toBeVisible();
    }
  });

  test("tiles sit still on load and replay their preset once on hover, focus or click", async ({
    page,
  }) => {
    await open(page);
    await page.waitForTimeout(300);
    for (const preset of ["fade-up", "scale-in", "trace"]) {
      expect(await playing(tile(page, preset)), preset).toBeNull();
    }
    await tile(page, "fade-up").hover();
    await expect.poll(() => playing(tile(page, "fade-up"))).toMatchObject({ name: "k-fade-up" });
    await tile(page, "scale-in").focus();
    await expect.poll(() => playing(tile(page, "scale-in"))).toMatchObject({ name: "k-scale-in" });
    await tile(page, "trace").click();
    await expect.poll(() => playing(tile(page, "trace"))).toMatchObject({ path: "k-trace" });

    // Each interaction plays it again from the start.
    const shape = tile(page, "scale-in").locator("[data-playing]");
    const first = await shape.evaluate((element) => {
      (element as HTMLElement & { marked?: true }).marked = true;
      return true;
    });
    expect(first).toBe(true);
    await tile(page, "scale-in").click();
    await expect
      .poll(() =>
        tile(page, "scale-in")
          .locator("[data-playing]")
          .evaluate((element) => Boolean((element as HTMLElement & { marked?: true }).marked)),
      )
      .toBe(false);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("a tile replays the reduced form: a short fade", async ({ page }) => {
      await open(page);
      await tile(page, "fade-up").click();
      await expect
        .poll(() => playing(tile(page, "fade-up")))
        .toMatchObject({ name: "k-fade", duration: "0.12s" });
      await tile(page, "scale-in").click();
      await expect
        .poll(() => playing(tile(page, "scale-in")))
        .toMatchObject({ name: "k-fade", duration: "0.12s" });
    });
  });

  test("the tokens table lists every motion token with Token, Value and Used by", async ({
    page,
  }) => {
    await open(page);
    const table = page.getByRole("table", { name: "Motion tokens" });
    await expect(table.getByRole("columnheader")).toHaveText(["Token", "Value", "Used by"]);
    const expected = motionTokenRows(tokens);
    const names = [
      ...tokens.motion.duration,
      ...tokens.motion.easing,
      ...tokens.motion.spring,
      ...tokens.motion.stagger,
      ...tokens.motion.depth,
    ].map((token) => token.name);
    expect(expected.map((row) => row.name)).toEqual(names);
    const rows = table.locator("tbody tr");
    await expect(rows).toHaveCount(names.length);
    for (const [index, row] of expected.entries()) {
      await expect(rows.nth(index).getByRole("cell")).toHaveText([
        row.token,
        row.value,
        row.usedBy,
      ]);
    }
    await expect(table.locator('tr[data-token="duration-fast"]').getByRole("cell")).toHaveText([
      "--duration-fast",
      "120ms",
      /the reduced-motion fade/,
    ]);
  });

  test("lists all 22 presets by group, with the 3D ones marked", async ({ page }) => {
    await open(page);
    await expect(page.locator('[aria-label="Built-in presets"]')).toBeVisible();
    const presets = page.locator('[aria-label="Built-in presets"] code');
    await expect(presets).toHaveCount(22);
    expect((await presets.allTextContents()).sort()).toEqual(Object.keys(motionPresets).sort());
    await expect(page.locator('[aria-label="Built-in presets"] dt')).toHaveText([
      "Enter",
      "Exit",
      "Layout",
      "Attention",
      "Kolam",
    ]);
    await expect(page.locator('[aria-label="Built-in presets"]')).toContainText("tilt-in (3D)");
  });

  test('"See all presets →" opens the preset gallery', async ({ page }) => {
    await open(page);
    const link = page.getByRole("link", { name: "See all presets →" });
    await expect(link).toHaveAttribute("href", "/motion");
    await link.click();
    await expect(page).toHaveURL(/\/motion$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Motion presets");
  });

  test("shows Play on scroll and the MotionConfig example under Reduced motion", async ({
    page,
  }) => {
    await open(page);
    await expect(page.getByRole("heading", { name: "Play on scroll" })).toBeVisible();
    await expect(
      page.locator("[data-slot=docs-code-block]").filter({ hasText: 'trigger="in-view"' }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Reduced motion" })).toBeVisible();
    await expect(
      page
        .locator("[data-slot=docs-code-block]")
        .filter({ hasText: '<MotionConfig reducedMotion="always">' })
        .first(),
    ).toBeVisible();
  });

  for (const look of [
    { name: "light", scheme: "light" },
    { name: "dark", scheme: "dark" },
  ] as const) {
    test(`has no axe violations, with a tile played (${look.name})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: look.scheme });
      await open(page);
      await tile(page, "trace").click();
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  }
});

test.describe("US-MOT-04 on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the page fits the screen with no sideways scroll", async ({ page }) => {
    await open(page);
    await expect(tile(page, "fade-up")).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
});
