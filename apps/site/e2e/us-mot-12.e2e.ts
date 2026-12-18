import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";

/**
 * The kolam spinner, check and pattern: their pages and playgrounds, their gallery cards and
 * their reduced-motion forms.
 */

async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator("[data-testid=effect-playground][data-ready]")).toBeVisible();
}

const panel = (page: Page) => page.getByTestId("customise-panel");
const code = (page: Page) => page.getByTestId("playground-code");
const stage = (page: Page) => page.getByTestId("playground-stage");
const card = (page: Page, name: string) => page.locator(`[data-effect="${name}"]`);

/** The rendered width of the element, in px. */
const width = (locator: Locator) =>
  locator.evaluate((element) => Math.round(element.getBoundingClientRect().width));

/** The running animations under the locator, by name, with their duration in ms. */
const running = (locator: Locator) =>
  locator.evaluate((element) =>
    element
      .getAnimations({ subtree: true })
      .filter((animation) => animation.playState === "running")
      .map((animation) => ({
        name: (animation as CSSAnimation).animationName,
        duration: Math.round(Number(animation.effect?.getComputedTiming().duration ?? 0)),
      })),
  );

/** How much of the pattern's line is drawn, as a share of it (0 to 1). */
const drawn = (pattern: Locator) =>
  pattern.locator("path[pathLength]").evaluate((path) => {
    const style = getComputedStyle(path);
    const dash = Number.parseFloat(style.strokeDasharray.split(/[ ,]+/)[0] ?? "0");
    const offset = Number.parseFloat(style.strokeDashoffset);
    return Math.round(Math.max(0, dash - offset) * 100) / 100;
  });

test.describe("US-MOT-12 Kolam line-art effects", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the spinner's page: a status that waits 300 ms, and Size, Label and Colour change the stage and the code", async ({
    page,
  }) => {
    await page.goto("/interactions/kolam-spinner");
    const spinner = stage(page).locator("[data-slot=kolam-spinner]");
    // The status region is there at once, empty, and fills once the wait is over.
    await expect(spinner).toHaveAttribute("role", "status");
    await expect(spinner).toHaveAttribute("data-motion-essential", "");
    await expect(spinner).toHaveAttribute("data-shown", "");
    await expect(spinner.locator(".sr-only")).toHaveText("Loading");
    await expect(stage(page)).toContainText("Publishing theme…");
    await expect(code(page)).toContainText("<KolamSpinner />");
    expect(await width(spinner)).toBe(40);
    expect((await running(spinner)).map((animation) => animation.name)).toEqual([
      "kolam-spinner-run",
    ]);

    await panel(page).getByRole("radio", { name: "64 px" }).check();
    await expect.poll(() => width(spinner)).toBe(64);
    await expect(code(page)).toContainText("<KolamSpinner size={64} />");

    await panel(page).getByRole("textbox", { name: "Label" }).fill("Publishing theme");
    await expect(spinner.locator(".sr-only")).toHaveText("Publishing theme");
    await expect(code(page)).toContainText('<KolamSpinner size={64} label="Publishing theme" />');

    await panel(page).getByRole("radio", { name: "Chart 2" }).check();
    await expect(spinner).toHaveAttribute("style", /var\(--chart-2\)/);
    await expect(code(page)).toContainText(
      '<KolamSpinner size={64} label="Publishing theme" color="chart-2" />',
    );

    await panel(page).getByRole("radio", { name: "24 px" }).check();
    await expect.poll(() => width(spinner)).toBe(24);
  });

  test("a load that ends within 300 ms never shows the spinner", async ({ page }) => {
    await page.goto("/preview/kolam-spinner");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    const fast = page.getByTestId("fast-publish");
    await fast.getByRole("button").click();
    await expect(fast).toContainText("Theme published");
    // The spinner was mounted for 100 ms and never drew or said anything.
    await expect(fast.locator("[data-slot=kolam-spinner]")).toHaveCount(0);

    const slow = page.getByTestId("slow-publish");
    await slow.getByRole("button").click();
    const spinner = slow.locator("[data-slot=kolam-spinner]");
    await expect(spinner).toHaveAttribute("role", "status");
    await expect(spinner).not.toHaveAttribute("data-shown");
    await expect(spinner).toHaveAttribute("data-shown", "");
    await expect(spinner.locator(".sr-only")).toHaveText("Publishing theme");
    await expect(slow).toContainText("Theme published");
  });

  test("the check's page: it draws, announces its label once, and Size and Label change it", async ({
    page,
  }) => {
    await open(page, "/interactions/kolam-check");
    const check = stage(page).locator("[data-slot=kolam-check]");
    await expect(check).toHaveAttribute("data-drawn", "");
    const live = check.locator("[aria-live=polite]");
    await expect(live).toHaveText("Done");
    await expect(stage(page)).toContainText("Theme published");
    await expect(code(page)).toContainText("<KolamCheck />");
    expect(await width(check)).toBe(40);

    await panel(page).getByRole("radio", { name: "64 px" }).check();
    await expect.poll(() => width(check)).toBe(64);
    await expect(code(page)).toContainText("<KolamCheck size={64} />");

    await panel(page).getByRole("textbox", { name: "Label" }).fill("Theme published");
    await expect(code(page)).toContainText('<KolamCheck size={64} label="Theme published" />');
    // Drawn again, and the new label said once it is.
    await expect(check).toHaveAttribute("data-drawn", "");
    await expect(check.locator("[aria-live=polite]")).toHaveText("Theme published");
    await expect(stage(page).locator("[aria-live]")).toHaveCount(1);
  });

  test("the pattern's page: an empty state, with Pattern, Animate, Unfinished and Line colour changing it", async ({
    page,
  }) => {
    await open(page, "/interactions/kolam-pattern");
    const empty = stage(page).locator("[data-slot=empty-state]");
    await expect(empty).toContainText("No projects yet");
    await expect(empty).toContainText("Start one and it will show here.");
    await expect(empty.getByRole("button", { name: "New project" })).toBeVisible();
    const pattern = stage(page).locator("[data-slot=kolam-pattern]");
    await expect(pattern).toHaveAttribute("aria-hidden", "true");
    await expect(pattern).toHaveAttribute("data-pattern", "lotus");
    await expect(pattern.locator("circle")).toHaveCount(5);
    await expect(code(page)).toContainText("<KolamPattern />");
    expect(await drawn(pattern)).toBe(1);

    await panel(page).getByRole("radio", { name: "Sikku" }).check();
    await expect(pattern).toHaveAttribute("data-pattern", "sikku");
    await expect(pattern.locator("circle")).toHaveCount(4);
    await expect(code(page)).toContainText('<KolamPattern name="sikku" />');

    await panel(page).getByRole("switch", { name: "Unfinished" }).click();
    await expect(pattern).toHaveAttribute("data-unfinished", "");
    await expect.poll(() => drawn(pattern)).toBe(0.25);
    await expect(code(page)).toContainText('<KolamPattern name="sikku" unfinished />');

    await panel(page).getByRole("switch", { name: "Animate" }).click();
    await expect(pattern).toHaveAttribute("data-tracing", "");
    await expect(code(page)).toContainText('<KolamPattern name="sikku" animate unfinished />');
    // It traces once, then stays where the trace ends.
    await expect.poll(() => drawn(pattern)).toBe(0.25);
    await expect.poll(async () => (await running(pattern)).length).toBe(0);

    await panel(page).getByRole("radio", { name: "Chart 3" }).check();
    await expect(pattern).toHaveAttribute("style", /var\(--chart-3\)/);
    await expect(code(page)).toContainText('lineColor="chart-3"');
  });

  test("only the first animated pattern on a page traces", async ({ page }) => {
    await page.goto("/preview/kolam-pattern");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    await expect(page.getByTestId("first-pattern")).toHaveAttribute("data-tracing", "");
    await expect(page.getByTestId("later-pattern")).not.toHaveAttribute("data-tracing");
    expect(await drawn(page.getByTestId("later-pattern"))).toBe(1);
    // An empty state's pattern stopped a quarter of the way.
    expect(await drawn(page.getByTestId("empty-pattern"))).toBe(0.25);
  });

  test("the gallery's Feedback cards hold a poster and play while hovered", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1600 });
    await page.goto("/interactions");
    for (const name of ["kolam-spinner", "kolam-check", "kolam-pattern"]) {
      await expect(card(page, name).locator("[data-slot=effect-family]")).toHaveText("Feedback");
      await expect(card(page, name)).not.toHaveAttribute("data-playing");
      await expect.poll(async () => (await running(card(page, name))).length, name).toBe(0);
    }
    // At rest: the spinner paused on the poster, the check drawn, the pattern a quarter drawn.
    await expect(card(page, "kolam-spinner").locator("[data-poster]")).toHaveCount(1);
    await expect(card(page, "kolam-check").locator("[data-slot=kolam-check]")).toHaveAttribute(
      "data-still",
      "",
    );
    expect(await drawn(card(page, "kolam-pattern").locator("[data-slot=kolam-pattern]"))).toBe(
      0.25,
    );

    const spinner = card(page, "kolam-spinner");
    await spinner.hover();
    await expect(spinner).toHaveAttribute("data-playing", "");
    await expect(spinner.locator("[data-poster]")).toHaveCount(0);
    await expect.poll(async () => (await running(spinner)).length).toBeGreaterThan(0);

    const check = card(page, "kolam-check");
    await check.hover();
    await expect(check).toHaveAttribute("data-playing", "");
    await expect(check.locator("[data-slot=kolam-check]")).not.toHaveAttribute("data-still");
    await expect(check.locator("[data-slot=kolam-check]")).toHaveAttribute("data-drawn", "");

    const pattern = card(page, "kolam-pattern");
    await pattern.hover();
    await expect(pattern.locator("[data-slot=kolam-pattern]")).toHaveAttribute("data-tracing", "");
    await page.getByRole("heading", { level: 1 }).hover();
    await expect(spinner.locator("[data-poster]")).toHaveCount(1);
    await expect.poll(async () => (await running(spinner)).length).toBe(0);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("the spinner turns three times slower, the check and the pattern show drawn at once", async ({
      page,
    }) => {
      await page.goto("/interactions/kolam-spinner");
      const spinner = stage(page).locator("[data-slot=kolam-spinner]");
      await expect(spinner).toHaveAttribute("data-shown", "");
      await expect
        .poll(async () => (await running(spinner)).map((animation) => animation.duration))
        .toEqual([4800]);

      await open(page, "/interactions/kolam-check");
      const check = stage(page).locator("[data-slot=kolam-check]");
      await expect(check).toHaveAttribute("data-still", "");
      await expect(check).toHaveAttribute("data-drawn", "");
      await expect(check.locator("[aria-live=polite]")).toHaveText("Done");
      expect(await running(check)).toEqual([]);

      await open(page, "/interactions/kolam-pattern?animate=true");
      const pattern = stage(page).locator("[data-slot=kolam-pattern]");
      await expect(pattern).toHaveAttribute("data-still", "");
      await expect(pattern).not.toHaveAttribute("data-tracing");
      expect(await drawn(pattern)).toBe(1);
      expect(await running(pattern)).toEqual([]);
    });

    test("the gallery's Feedback cards stay at their poster, hovered or not", async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 1600 });
      await page.goto("/interactions");
      for (const name of ["kolam-spinner", "kolam-check", "kolam-pattern"]) {
        await card(page, name).hover();
        await page.waitForTimeout(200);
        await expect(card(page, name)).not.toHaveAttribute("data-playing");
        expect(await running(card(page, name)), name).toEqual([]);
      }
    });
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`the three pages and the gallery have no axe violations (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      for (const name of ["kolam-spinner", "kolam-check", "kolam-pattern"]) {
        await open(page, `/interactions/${name}`);
        await page.waitForTimeout(800);
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations, name).toEqual([]);
      }
      await page.goto("/interactions");
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations, "gallery").toEqual([]);
    });
  }
});
