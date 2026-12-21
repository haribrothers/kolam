import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import {
  onCode,
  openAnimation,
  pickLook,
  pickStyle,
  pickTheme,
  playgroundFrame,
  showRail,
  showView,
  toggleReducedMotion,
} from "./support/animation-playground";

/** One page of each kind: a preset, effects, a background, a moment and a component effect. */
const pages = [
  "/motion/fade-up",
  "/motion/stagger-list",
  "/motion/trace",
  "/effects/marquee",
  "/effects/glow-card",
  "/effects/number-roll",
  "/backgrounds/pulli-field",
  "/interactions/kolam-spinner",
  "/interactions/ripple",
  "/interactions/glass-refraction",
] as const;

const stage = (page: Page) => page.getByTestId("playground-stage");
const body = (page: Page) => page.getByTestId("preview-layout");
const query = (page: Page) => new URL(page.url()).search;
const height = async (page: Page) => (await body(page).boundingBox())?.height;

test.describe("US-MOT-67 Use one playground on every animation and component page", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("is 560 px high whatever the item, its controls or its code", async ({ page }) => {
    for (const path of pages) {
      await openAnimation(page, path);
      expect(await height(page), path).toBe(560);
      await showRail(page, "Style");
      expect(await height(page), path).toBe(560);
      await showView(page, "Code");
      expect(await height(page), path).toBe(560);
    }
    await page.goto("/docs/components/button");
    expect(await height(page)).toBe(560);
    await page.setViewportSize({ width: 640, height: 1000 });
    await openAnimation(page, "/backgrounds/pulli-field");
    expect(await height(page)).toBe(560);
  });

  test("scrolls the rail and the stage on their own", async ({ page }) => {
    await openAnimation(page, "/backgrounds/pulli-field");
    const rail = page.getByTestId("rail-scroll");
    expect(await rail.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(
      true,
    );
    const top = async () => (await stage(page).boundingBox())?.y;
    const before = await top();
    await rail.evaluate((element) => element.scrollTo(0, element.scrollHeight));
    await expect(page.getByRole("radiogroup", { name: "Quiet shape" })).toBeInViewport();
    expect(await top()).toBe(before);
    expect(
      await page
        .getByTestId("stage-scroll")
        .evaluate((element) => getComputedStyle(element).overflowY),
    ).toBe("auto");
  });

  test("the bar has Preview and Code, the sample switch where there is one, and Replay", async ({
    page,
  }) => {
    for (const path of pages) {
      await openAnimation(page, path);
      const bar = page.getByTestId("playground-bar");
      await expect(bar.getByRole("tab")).toHaveText(["Preview", "Code"]);
      await expect(bar.getByRole("button", { name: "Replay" })).toBeVisible();
      await expect(bar.getByRole("radiogroup", { name: "Sample content" })).toHaveCount(
        path === "/effects/marquee" ? 1 : 0,
      );
    }
  });

  test("the Code tab hides the rail, takes the full width and scrolls inside, with Copy code and the share link", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/marquee?sample=images&speed=fast");
    await onCode(page, async (code) => {
      await expect(page.getByTestId("customise-rail")).toHaveCount(0);
      expect((await code.boundingBox())?.width).toBe((await body(page).boundingBox())?.width);
      const scroll = page.getByTestId("code-scroll");
      expect(await scroll.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(
        true,
      );
      await expect(code.getByRole("button", { name: "Copy code" })).toBeVisible();
      await expect(code.getByTestId("share-comment")).toContainText(
        "/effects/marquee?speed=fast&sample=images",
      );
      await expect(code.getByTestId("playground-code")).toContainText(
        '<Marquee label="Photos" speed="fast">',
      );
      await expect(code.getByTestId("playground-code")).not.toContainText("gap=");
    });
    await expect(page.getByTestId("customise-rail")).toBeVisible();
  });

  test("opens on Props and a component page on Style; Reset is the open tab's, and the rail folds", async ({
    page,
  }) => {
    for (const path of pages) {
      await openAnimation(page, path);
      const tabs = page.getByRole("tablist", { name: "Customise" }).getByRole("tab");
      await expect(tabs, path).toHaveText(["Props", "Style"]);
      await expect(tabs.first(), path).toHaveAttribute("aria-selected", "true");
    }
    await openAnimation(page, "/effects/marquee?speed=fast&stage-mode=dark&stage-dir=rtl");
    await (await showRail(page, "Style")).getByRole("button", { name: "Reset" }).click();
    await expect.poll(() => query(page)).toBe("?speed=fast");
    await pickStyle(page, "RTL");
    await (await showRail(page, "Props")).getByRole("button", { name: "Reset" }).click();
    await expect.poll(() => query(page)).toBe("?stage-dir=rtl");

    const width = async () => (await stage(page).boundingBox())?.width ?? 0;
    const before = await width();
    await page.getByRole("button", { name: "Hide customise panel" }).click();
    expect(await width()).toBeGreaterThan(before + 200);
    await page.getByRole("button", { name: "Show customise panel" }).click();
    expect(await width()).toBe(before);

    await page.goto("/docs/components/button");
    await expect(
      page.getByRole("tablist", { name: "Customise" }).getByRole("tab", { name: "Style" }),
    ).toHaveAttribute("aria-selected", "true");
  });

  test("a background fills the stage from edge to edge, and no stage draws dots", async ({
    page,
  }) => {
    for (const path of pages) {
      await openAnimation(page, path);
      const drawn = await stage(page).evaluate((element) => {
        const own: string[] = [];
        for (
          let at: Element | null = element;
          at && !at.matches("section");
          at = at.parentElement
        ) {
          const { backgroundImage, backgroundSize } = getComputedStyle(at);
          // A pattern is a small picture that repeats; the Glass look's own tint is one large one.
          own.push(backgroundImage === "none" ? "none" : backgroundSize.replace(/, auto/g, ""));
        }
        return own;
      });
      expect(
        drawn.every((size) => size === "none" || size === "auto"),
        `${path}: ${drawn}`,
      ).toBe(true);
    }
    await openAnimation(page, "/backgrounds/pulli-field");
    const field = stage(page).locator("[data-slot=pulli-field]");
    expect(await field.boundingBox()).toEqual(await stage(page).boundingBox());
    // Only the page's own background is behind it, whatever the stage's other items sit on.
    const sunken = await stage(page).evaluate((element) => {
      const probe = document.createElement("i");
      probe.style.color = "var(--background)";
      element.append(probe);
      const same = getComputedStyle(probe).color === getComputedStyle(element).backgroundColor;
      probe.remove();
      return same;
    });
    expect(sunken).toBe(true);
  });

  test("anything else sits centred on plain background-sunken; glass keeps its own backdrop", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/glow-card");
    const [box, card] = [
      await stage(page).boundingBox(),
      await stage(page).locator("[data-slot=glow-card]").boundingBox(),
    ];
    if (!box || !card) throw new Error("nothing on the stage");
    expect(card.x + card.width / 2).toBeCloseTo(box.x + box.width / 2, 0);
    expect(card.y + card.height / 2).toBeCloseTo(box.y + box.height / 2, 0);
    expect(
      await stage(page).evaluate((element) => {
        const probe = document.createElement("i");
        probe.style.color = "var(--background-sunken)";
        element.append(probe);
        const same = getComputedStyle(probe).color === getComputedStyle(element).backgroundColor;
        probe.remove();
        return same;
      }),
    ).toBe(true);

    await openAnimation(page, "/interactions/glass-refraction");
    const scene = page.getByTestId("glass-scene");
    expect(await scene.boundingBox()).toEqual(await stage(page).boundingBox());
    expect(await scene.evaluate((element) => getComputedStyle(element).backgroundImage)).toContain(
      "gradient",
    );
  });

  test("the URL carries the theme, mode, look, direction and reduced motion with the controls", async ({
    page,
    context,
  }) => {
    await openAnimation(page, "/effects/marquee");
    await page.getByRole("switch", { name: "Reverse" }).click();
    await pickTheme(page, "Peacock");
    await pickLook(page, "Material");
    await pickStyle(page, "Dark");
    await pickStyle(page, "RTL");
    await toggleReducedMotion(page);
    await expect
      .poll(() => query(page))
      .toBe(
        "?reverse=true&stage-theme=peacock&stage-look=material&stage-mode=dark&stage-dir=rtl&stage-motion=reduced",
      );

    const other = await context.newPage();
    await openAnimation(other, `/effects/marquee${query(page)}`);
    await expect(other.getByRole("switch", { name: "Reverse" })).toBeChecked();
    await expect(stage(other)).toHaveAttribute("data-look", "material");
    await expect(stage(other)).toHaveAttribute("data-mode", "dark");
    await expect(stage(other)).toHaveAttribute("dir", "rtl");
    await expect(stage(other)).toHaveAttribute("data-reduced", "");
    await expect(
      other.locator("[data-theme=peacock] > [data-testid=playground-stage]"),
    ).toBeVisible();
    const style = await showRail(other, "Style");
    await expect(style.getByRole("combobox", { name: "Theme" })).toHaveText("Peacock");
    await expect(style.getByRole("switch", { name: "Reduced motion" })).toBeChecked();
  });

  test("a value the stage can't take falls back to its default and is dropped", async ({
    page,
  }) => {
    await openAnimation(
      page,
      "/effects/marquee?stage-theme=warp&stage-look=shiny&stage-mode=dim&stage-dir=up&stage-motion=off&gap=lg",
    );
    await expect.poll(() => query(page)).toBe("?gap=lg");
    await expect(stage(page)).not.toHaveAttribute("data-look");
    await expect(stage(page)).toHaveAttribute("dir", "ltr");
  });

  test("Tab goes through the bar, the stage, then the rail, and arrow keys move each tab list", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/ripple");
    const preview = page.getByRole("tab", { name: "Preview" });
    await preview.focus();
    const where = () =>
      page.evaluate(() => {
        const at = document.activeElement;
        for (const part of ["playground-bar", "playground-stage", "customise-rail"]) {
          if (at?.closest(`[data-testid=${part}]`)) return part;
        }
        return "out";
      });
    const seen = [await where()];
    for (let i = 0; i < 24 && seen.at(-1) !== "out"; i++) {
      await page.keyboard.press("Tab");
      const at = await where();
      if (at !== seen.at(-1)) seen.push(at);
    }
    expect(seen).toEqual(["playground-bar", "playground-stage", "customise-rail", "out"]);

    const props = page.getByRole("tab", { name: "Props" });
    await props.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Style" })).toBeFocused();
    await preview.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Code" })).toBeFocused();
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("the bar of a background, with its Download button, takes two rows", async ({ page }) => {
      await openAnimation(page, "/backgrounds/pulli-field");
      const bar = page.getByTestId("playground-bar");
      await expect(bar.getByRole("button", { name: "Download" })).toBeVisible();
      await expect(bar.getByRole("link", { name: "Expand" })).toBeVisible();
      const tops = await bar
        .locator("[role=tablist], button:not([role=tab]), a")
        .evaluateAll((elements) =>
          elements
            .map((element) => element.getBoundingClientRect())
            .filter((box) => box.width > 0)
            .map((box) => Math.round(box.top + box.height / 2)),
        );
      expect(new Set(tops).size).toBe(2);
    });

    test("Customise opens the component pages' bottom sheet with the stage in view above it", async ({
      page,
    }) => {
      for (const path of ["/backgrounds/pulli-field", "/motion/fade-up"]) {
        await openAnimation(page, path);
        await page.getByTestId("customise-button").click();
        const sheet = page.getByTestId("customise-sheet");
        await expect(sheet.getByRole("tab", { name: "Props" })).toBeFocused();
        await expect
          .poll(async () => {
            const [shown, above] = [await sheet.boundingBox(), await stage(page).boundingBox()];
            return shown && above ? above.y >= 0 && above.y + above.height <= shown.y + 1 : false;
          })
          .toBe(true);
        expect((await stage(page).boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(200);
        await page.keyboard.press("Escape");
        await expect(sheet).toBeHidden();
      }
      const widths = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      expect(widths[0]).toBe(widths[1]);
    });
  });

  for (const scheme of ["light", "dark"] as const) {
    for (const width of [1440, 390]) {
      test(`has no axe violations on Style and on Code (${scheme}, ${width} px)`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 1000 });
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
        for (const path of ["/backgrounds/pulli-field", "/motion/fade-up"]) {
          await openAnimation(page, path);
          if (width === 1440) {
            await showRail(page, "Style");
          } else {
            await page.getByTestId("customise-button").click();
            await page.getByTestId("customise-sheet").getByRole("tab", { name: "Style" }).click();
          }
          await expect(page.getByRole("radiogroup", { name: "Mode" })).toBeVisible();
          // Axe reads colours as they end up: the sheet fades in, with reduced motion too.
          await page.waitForFunction(() =>
            document
              .getAnimations()
              .every(
                (animation) =>
                  animation.playState !== "running" ||
                  animation.effect?.getComputedTiming().iterations === Number.POSITIVE_INFINITY,
              ),
          );
          const style = await new AxeBuilder({ page }).analyze();
          expect(style.violations, path).toEqual([]);
          if (width === 390) {
            await page.keyboard.press("Escape");
            await expect(page.getByTestId("customise-sheet")).toBeHidden();
          }
          await playgroundFrame(page).getByRole("tab", { name: "Code" }).click();
          const code = await new AxeBuilder({ page }).analyze();
          expect(code.violations, path).toEqual([]);
        }
      });
    }
  }
});
