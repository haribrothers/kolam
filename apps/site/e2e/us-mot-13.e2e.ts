import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";

/**
 * KolamWipe: the motion docs' "Page changes" demo, and the wipe on a real route change in the
 * site's internal two-page app, which is set up as the docs show for the Next.js App Router.
 */

const demo = (page: Page) => page.getByTestId("page-change-demo");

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

/**
 * Records, on every frame, the wipe's mode on the root, the panel's phase and the animations
 * running on the page and its view-transition layers, so a test can read back what played.
 */
function recordWipe() {
  const seen = { modes: [] as string[], phases: [] as string[], animations: [] as string[] };
  (window as unknown as { kolamWipeSeen: typeof seen }).kolamWipeSeen = seen;
  const note = (list: string[], value: string | undefined) => {
    if (value && list.at(-1) !== value) list.push(value);
  };
  const frame = () => {
    note(seen.modes, document.documentElement.dataset.kolamWipeMode);
    note(seen.phases, document.querySelector<HTMLElement>("[data-kolam-wipe]")?.dataset.phase);
    for (const animation of document.getAnimations()) {
      const effect = animation.effect as KeyframeEffect | null;
      const name = `${effect?.pseudoElement ?? ""} ${(animation as CSSAnimation).animationName} ${Math.round(Number(effect?.getComputedTiming().duration ?? 0))}`;
      if (!seen.animations.includes(name)) seen.animations.push(name);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

const seen = (page: Page) =>
  page.evaluate(
    () =>
      (
        window as unknown as {
          kolamWipeSeen: { modes: string[]; phases: string[]; animations: string[] };
        }
      ).kolamWipeSeen,
  );

/** Opens the app's Projects page, ready for a link to be followed. */
async function openApp(page: Page) {
  await page.addInitScript(recordWipe);
  await page.goto("/system/kolam-wipe/projects");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Projects");
  await expect(page.locator("[data-kolam-wipe]")).toHaveAttribute("data-phase", "idle");
  // Hydrated: the wipe listens for link clicks.
  await page.waitForLoadState("networkidle");
}

test.describe("US-MOT-13 Page changes with the kolam wipe", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('the motion docs\' "Page changes" section has the demo beside the layout code', async ({
    page,
  }) => {
    await page.goto("/docs/motion");
    await expect(page.getByRole("heading", { name: "Page changes", level: 2 })).toBeVisible();
    await expect(demo(page)).toBeVisible();
    await expect(demo(page)).toHaveAttribute("data-page", "projects");
    // Nothing plays on load.
    expect(await running(demo(page))).toEqual([]);
    const section = page.locator("main");
    await expect(section).toContainText('import { KolamWipe } from "@kolamui/motion/transition"');
    await expect(section).toContainText("const path = usePathname()");
    await expect(section).toContainText("<KolamWipe routeKey={path}>{children}</KolamWipe>");
    await expect(section).toContainText("<PageWipe>{children}</PageWipe>");
    await expect(section).toContainText("<KolamWipe routeKey={useLocation().pathname}>");
    // The demo and its code sit side by side.
    const demoBox = await demo(page).boundingBox();
    const codeBox = await demo(page).locator("xpath=following-sibling::*[1]").boundingBox();
    expect(codeBox?.x ?? 0).toBeGreaterThan((demoBox?.x ?? 0) + (demoBox?.width ?? 0) - 2);
  });

  test("hovering the demo wipes Projects to Settings; focusing it wipes back", async ({ page }) => {
    await page.goto("/docs/motion");
    await demo(page).scrollIntoViewIfNeeded();
    await demo(page).hover();
    await expect(demo(page)).toHaveAttribute("data-playing", "");
    await expect(demo(page)).toHaveAttribute("data-page", "settings");
    const names = (await running(demo(page))).map((animation) => animation.name).sort();
    expect(names).toEqual(["docs-wipe-leave", "docs-wipe-pass"]);
    expect(
      (await running(demo(page))).find((animation) => animation.name === "docs-wipe-pass")
        ?.duration,
    ).toBe(640);
    await expect(demo(page)).not.toHaveAttribute("data-playing");
    await expect(demo(page).getByText("Settings", { exact: true })).toHaveCount(2);

    await page.mouse.move(0, 0);
    await demo(page).focus();
    await expect(demo(page)).toHaveAttribute("data-page", "projects");
    await expect(demo(page)).not.toHaveAttribute("data-playing");
  });

  test("following a link in the app plays the wipe through a view transition", async ({ page }) => {
    await openApp(page);
    await page
      .getByRole("navigation", { name: "App" })
      .getByRole("link", { name: "Settings" })
      .click();
    await expect(page).toHaveURL(/\/system\/kolam-wipe\/settings$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Settings");
    await expect(page.locator("[data-kolam-wipe]")).toHaveAttribute("data-phase", "idle");
    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset.kolamWipeMode))
      .toBeUndefined();
    const what = await seen(page);
    expect(what.modes).toEqual(["wipe"]);
    expect(what.phases).toEqual(["idle", "wipe", "idle"]);
    expect(what.animations).toContain("::view-transition-group(kolam-wipe) kolam-wipe-pass 640");
    expect(what.animations).toContain("::view-transition-new(root) kolam-wipe-show 640");

    // Back the other way, and the panel rests out of sight again.
    await page
      .getByRole("navigation", { name: "App" })
      .getByRole("link", { name: "Projects" })
      .click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Projects");
    await expect(page.locator("[data-kolam-wipe]")).toHaveAttribute("data-phase", "idle");
    await expect(page.locator("[data-kolam-wipe]")).toBeHidden();
  });

  test("without view transitions, the panel slides off the new page as it shows", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      // A browser without the View Transitions API.
      delete (Document.prototype as Partial<Document>).startViewTransition;
    });
    await openApp(page);
    await page
      .getByRole("navigation", { name: "App" })
      .getByRole("link", { name: "Settings" })
      .click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Settings");
    await expect(page.locator("[data-kolam-wipe]")).toHaveAttribute("data-phase", "idle");
    const what = await seen(page);
    expect(what.modes).toEqual([]);
    expect(what.phases).toEqual(["idle", "uncover", "idle"]);
    expect(what.animations).toContain(" kolam-wipe-uncover 320");
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("a route change is a 120 ms cross-fade, with no panel", async ({ page }) => {
      await openApp(page);
      await page
        .getByRole("navigation", { name: "App" })
        .getByRole("link", { name: "Settings" })
        .click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Settings");
      await expect
        .poll(() => page.evaluate(() => document.documentElement.dataset.kolamWipeMode))
        .toBeUndefined();
      const what = await seen(page);
      expect(what.modes).toEqual(["fade"]);
      expect(what.phases).toEqual(["idle"]);
      expect(what.animations.some((name) => name.includes("kolam-wipe-pass"))).toBe(false);
      expect(
        what.animations.some(
          (name) => name.startsWith("::view-transition-new(root)") && name.endsWith(" 120"),
        ),
      ).toBe(true);
    });

    test("the docs demo fades the page in 120 ms and shows no panel", async ({ page }) => {
      await page.goto("/docs/motion");
      await demo(page).scrollIntoViewIfNeeded();
      await expect(demo(page).getByTestId("wipe-panel")).toBeHidden();
      await demo(page).hover();
      await expect(demo(page)).toHaveAttribute("data-page", "settings");
      const playing = await running(demo(page));
      expect(playing.every((animation) => animation.name === "docs-wipe-fade")).toBe(true);
      await expect(demo(page)).not.toHaveAttribute("data-playing");
    });
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`the motion docs and the app have no axe violations (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/docs/motion");
      let results = await new AxeBuilder({ page }).analyze();
      expect(results.violations, "docs").toEqual([]);
      await page.goto("/system/kolam-wipe/projects");
      results = await new AxeBuilder({ page }).analyze();
      expect(results.violations, "app").toEqual([]);
    });
  }
});
