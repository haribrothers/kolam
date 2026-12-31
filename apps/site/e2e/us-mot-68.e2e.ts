import AxeBuilder from "@axe-core/playwright";
import {
  expectCode,
  onCode,
  openAnimation,
  pickPreset,
  pickStyle,
  showRail,
} from "./support/animation-playground";
import { expect, type Page, test } from "./support/test";

/** One item of each kind, with a setting that its address holds. */
const items = [
  ["/backgrounds/pulli-field", "Pulli field", "preset=festival"],
  ["/effects/marquee", "Marquee", "speed=fast"],
  ["/interactions/kolam-spinner", "Kolam spinner", "size=64"],
  ["/interactions/ripple", "Ripple", "ripple=false"],
  ["/motion/fade-up", "fade-up", "ease=linear"],
] as const;

const stage = (page: Page) => page.getByTestId("playground-stage");
const bar = (page: Page) => page.getByTestId("playground-bar");
const expand = (page: Page) => page.getByTestId("expand").filter({ visible: true });
const close = (page: Page) => page.getByTestId("close-expanded");
const address = (page: Page) => {
  const { pathname, search } = new URL(page.url());
  return `${pathname}${search}`;
};
const params = (page: Page) => new URL(page.url()).searchParams;
/** The component preview's document, whose attributes say how the stage is drawn. */
const component = (page: Page) =>
  page.getByTestId("component-preview").contentFrame().locator("html");

/** The frame of an expanded page, once it has read its settings. */
const expandedReady = async (page: Page, path: string) => {
  await expect(page).toHaveURL((url) => url.pathname === `${path}/playground`);
  await expect(page.getByTestId("expanded-page")).toBeVisible();
  if (!path.startsWith("/docs/")) await expect(page.locator("[data-ready]").first()).toBeVisible();
};

test.describe("US-MOT-68 Expand any playground to a full-width page", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  for (const [path, title, setting] of items) {
    test(`${path} expands with its settings into a page that fills the window`, async ({
      page,
    }) => {
      await openAnimation(page, `${path}?${setting}`);
      const link = expand(page);
      await expect(link).toHaveAttribute("href", `${path}/playground?${setting}`);
      await expect(link).toHaveRole("link");
      await expect(link).toHaveAccessibleName("Expand");
      await link.click();
      await expandedReady(page, path);
      expect(params(page).toString()).toBe(setting);

      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      for (const name of ["Preview", "Code"]) {
        await expect(bar(page).getByRole("tab", { name })).toBeVisible();
      }
      await expect(bar(page).getByRole("button", { name: "Replay" })).toBeVisible();
      await expect(close(page)).toHaveAttribute("href", `${path}?${setting}`);
      // Nothing of the site around it: no header, sidebar or footer, and no scrolling.
      await expect(page.getByRole("banner")).toHaveCount(0);
      await expect(page.getByRole("contentinfo")).toHaveCount(0);
      await expect(page.getByRole("navigation")).toHaveCount(0);
      const frame = await page
        .getByTestId("effect-playground")
        .or(page.getByTestId("preset-playground"))
        .boundingBox();
      expect(frame).toEqual({ x: 0, y: 0, width: 1440, height: 900 });
      expect((await bar(page).boundingBox())?.height ?? 99).toBeLessThanOrEqual(64);

      await close(page).click();
      await expect(page).toHaveURL((url) => url.pathname === path);
      await expect(page.locator("[data-ready]").first()).toBeVisible();
      await expect.poll(() => address(page)).toBe(`${path}?${setting}`);
    });
  }

  test("with the rail hidden the stage takes the window's width, and the edge button brings it back", async ({
    page,
  }) => {
    for (const path of ["/backgrounds/pulli-field", "/docs/components/button"]) {
      await page.goto(`${path}/playground`);
      const surface = stage(page).or(page.getByTestId("preview-stage"));
      await expect(surface).toBeVisible();
      await page.getByRole("button", { name: "Hide customise panel" }).click();
      await expect.poll(async () => (await surface.boundingBox())?.width).toBe(1440);
      const show = page.getByRole("button", { name: "Show customise panel" });
      const at = await show.boundingBox();
      expect((at?.x ?? 0) + (at?.width ?? 0)).toBeGreaterThan(1440 - 24);
      await show.click();
      await expect(page.getByTestId("customise-panel")).toBeVisible();
      await expect.poll(async () => (await surface.boundingBox())?.width).toBeLessThan(1200);
    }
  });

  test("settings changed on the expanded page come back with Close and with the browser's Back", async ({
    page,
  }) => {
    for (const back of ["Close", "Back"]) {
      await openAnimation(page, "/effects/marquee?speed=fast");
      await expand(page).click();
      await expandedReady(page, "/effects/marquee");
      await page.getByTestId("stage-sample").getByRole("radio", { name: "Images" }).click();
      await pickPreset(page, "Slow train");
      await pickStyle(page, "Dark");
      const settings = "preset=slow-train&sample=images&stage-mode=dark";
      await expect.poll(() => params(page).toString()).toBe(settings);
      if (back === "Close") await close(page).click();
      else await page.goBack();
      await expect(page, back).toHaveURL((url) => url.pathname === "/effects/marquee");
      await expect.poll(() => params(page).toString(), { message: back }).toBe(settings);
      await expect(stage(page)).toHaveAttribute("data-mode", "dark");
      const rail = await showRail(page, "Props");
      await expect(rail.getByRole("combobox", { name: "Preset" })).toHaveText("Slow train");
    }
  });

  test("the expanded address opens the same item and settings for anyone", async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await openAnimation(
      page,
      "/effects/glow-card/playground?preset=ember&glow=%23c2410c&stage-theme=peacock",
    );
    await expectCode(page, '<GlowCard preset="ember" glow="#c2410c">');
    await onCode(page, (code) =>
      expect(code.getByTestId("share-comment")).toContainText("/effects/glow-card/playground?"),
    );
    await expect(
      page.locator("[data-theme=peacock] > [data-testid=playground-stage]"),
    ).toBeVisible();
    await context.close();
  });

  test("a component expands with its example, theme, look, mode, device and props", async ({
    page,
    browser,
  }) => {
    await page.goto("/docs/components/button");
    await page.getByRole("combobox", { name: "Theme" }).click();
    await page.getByRole("option", { name: "Peacock" }).click();
    await page
      .getByTestId("customise-panel")
      .getByRole("button", { name: "Dark", exact: true })
      .click();
    await page.getByRole("button", { name: "Brutal" }).click();
    await page.getByRole("radio", { name: "Tablet" }).click();
    await page.getByRole("tab", { name: "Props" }).click();
    await page
      .getByTestId("customise-panel")
      .getByRole("switch", { name: "Loading", exact: true })
      .click();
    await expect(expand(page)).toHaveAccessibleName("Expand");
    await expand(page).click();
    await expandedReady(page, "/docs/components/button");
    const wanted = {
      theme: "peacock",
      look: "brutal",
      mode: "dark",
      device: "tablet",
      primitives: "base-ui",
      view: "single",
      "p.loading": "true",
    };
    await expect.poll(() => Object.fromEntries(params(page))).toEqual(wanted);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Button");
    await expect(bar(page).getByRole("combobox", { name: "Example" })).toBeVisible();

    // Someone else, with nothing stored in their browser, sees the same.
    const other = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const theirs = await other.newPage();
    await theirs.goto(page.url());
    await expect(component(theirs)).toHaveAttribute("data-theme", "peacock");
    await expect(component(theirs)).toHaveAttribute("data-mode", "dark");
    await expect(component(theirs).locator("body")).toHaveAttribute("data-look", "brutal");
    await expect(theirs.getByTestId("preview-stage")).toHaveAttribute("data-device", "tablet");
    await expect(theirs.getByTestId("stage-caption")).toContainText("loading");
    // Looking at a link stores nothing.
    expect(
      await theirs.evaluate(() => window.localStorage.getItem("kolam-docs-preview")),
    ).toBeNull();
    await theirs.getByTestId("close-expanded").click();
    await expect(theirs).toHaveURL((url) => url.pathname === "/docs/components/button");
    await expect(component(theirs)).toHaveAttribute("data-theme", "peacock");
    await expect(theirs.getByTestId("stage-caption")).toContainText("loading");
    await other.close();

    // Back here, after another change.
    await page
      .getByTestId("customise-panel")
      .getByRole("radio", { name: "lg", exact: true })
      .click();
    await expect.poll(() => params(page).get("p.size")).toBe("lg");
    await page.goBack();
    await expect(page).toHaveURL((url) => url.pathname === "/docs/components/button");
    await expect(page.getByTestId("stage-caption")).toContainText("lg");
    await expect(page.getByTestId("preview-stage")).toHaveAttribute("data-device", "tablet");
    // The item's page keeps its short address.
    await expect.poll(() => address(page)).toBe("/docs/components/button");
  });

  test("a component's example goes along and comes back", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    const example = page.getByRole("combobox", { name: "Example" });
    await example.click();
    const second = page.getByRole("option").nth(1);
    const name = (await second.textContent()) ?? "";
    await second.click();
    await expect(example).toHaveText(name);
    const slug = params(page).get("example");
    await expand(page).click();
    await expandedReady(page, "/docs/components/dialog");
    await expect(example).toHaveText(name);
    expect(params(page).get("example")).toBe(slug);
    await close(page).click();
    await expect.poll(() => address(page)).toBe(`/docs/components/dialog?example=${slug}`);
    await expect(example).toHaveText(name);
  });

  test("is left out of search engines and points them to the item's page", async ({ page }) => {
    for (const [path] of [...items, ["/docs/components/button"] as const]) {
      const response = await page.goto(`${path}/playground`);
      expect(response?.status(), path).toBe(200);
      await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", /noindex/);
      const canonical = await page.locator("link[rel=canonical]").getAttribute("href");
      expect(new URL(canonical ?? "").pathname).toBe(path);
    }
  });

  test("an item the build doesn't publish is a 404, and /motion/playground still redirects", async ({
    page,
    request,
  }) => {
    for (const path of [
      "/effects/nothing/playground",
      // A background isn't an effect, and an effect isn't a component.
      "/effects/pulli-field/playground",
      "/docs/components/marquee/playground",
      "/docs/components/nothing/playground",
      "/motion/nothing/playground",
    ]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
    // The page moves on by itself, so only the address is waited for.
    await page.goto("/motion/playground?preset=pop", { waitUntil: "commit" });
    await expect(page).toHaveURL(/\/motion\/pop$/);
  });

  test("can be used with the keyboard", async ({ page }) => {
    await openAnimation(page, "/effects/glow-card");
    await expand(page).focus();
    await page.keyboard.press("Enter");
    await expandedReady(page, "/effects/glow-card");
    await page.getByRole("button", { name: "Hide customise panel" }).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Show customise panel" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("customise-panel")).toBeVisible();
    await close(page).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL((url) => url.pathname === "/effects/glow-card");
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    for (const path of ["/backgrounds/pulli-field", "/docs/components/button"]) {
      test(`${path}: the stage fills the screen and Customise opens the bottom sheet`, async ({
        page,
      }) => {
        await page.goto(`${path}/playground`);
        const surface = stage(page).or(page.getByTestId("preview-stage"));
        await expect(surface).toBeVisible();
        const [top, box] = [await bar(page).boundingBox(), await surface.boundingBox()];
        expect(top?.height ?? 999).toBeLessThanOrEqual(124);
        expect(box?.width).toBe(390);
        expect((box?.y ?? 0) + (box?.height ?? 0)).toBeGreaterThanOrEqual(843);
        await page.getByRole("button", { name: "Customise" }).click();
        const sheet = page.getByTestId("customise-sheet");
        await expect(sheet.getByRole("tab", { name: "Props" })).toBeVisible();
        await expect
          .poll(async () => {
            const [panel, above] = [await sheet.boundingBox(), await surface.boundingBox()];
            return panel && above ? above.y + above.height <= panel.y + 1 : false;
          })
          .toBe(true);
        expect((await surface.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(200);
        await page.keyboard.press("Escape");
        await expect(sheet).toBeHidden();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBe(0);
      });
    }
  });

  for (const scheme of ["light", "dark"] as const) {
    for (const width of [1440, 390]) {
      test(`has no axe violations (${scheme}, ${width} px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
        for (const path of ["/backgrounds/pulli-field", "/motion/fade-up", "/effects/marquee"]) {
          await openAnimation(page, `${path}/playground`);
          // Colours are measured once the entrance has finished.
          await page.evaluate(() =>
            Promise.all(
              document
                .getAnimations()
                .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
                .map((animation) => animation.finished.catch(() => {})),
            ).then(() => {}),
          );
          expect((await new AxeBuilder({ page }).analyze()).violations, path).toEqual([]);
        }
        await page.goto("/docs/components/button/playground");
        await expect(component(page)).toBeVisible();
        const results = await new AxeBuilder({ page }).exclude("iframe").analyze();
        expect(results.violations).toEqual([]);
      });
    }
  }
});
