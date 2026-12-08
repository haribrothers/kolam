import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { galleryEffects } from "../src/lib/effects-gallery";

async function open(page: Page) {
  await page.goto("/effects");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Effects");
  await expect(page.getByTestId("effect-card")).toHaveCount(galleryEffects.length);
}

const card = (page: Page, name: string) => page.locator(`[data-effect="${name}"]`);
const previews = (page: Page) => page.locator("[data-slot=effect-preview]");

/** Animations under the locator that run and would be seen moving (not one-frame fades). */
function moving(locator: Locator) {
  return locator.evaluate(
    (element) =>
      element
        .getAnimations({ subtree: true })
        .filter((animation) => animation.playState === "running")
        .filter((animation) => {
          const timing = animation.effect?.getComputedTiming();
          return Number(timing?.duration ?? 0) > 100 || timing?.iterations === Infinity;
        }).length,
  );
}

/** How many columns the card grid has. */
const columns = (page: Page) =>
  page
    .getByTestId("effect-card")
    .first()
    .evaluate(
      (element) =>
        getComputedStyle(element.closest("ul") as HTMLElement).gridTemplateColumns.split(" ")
          .length,
    );

/** Marks html with the high-contrast theme before the page starts. */
const highContrast = (page: Page) =>
  page.addInitScript(() => {
    const mark = () => document.documentElement?.setAttribute("data-theme", "high-contrast");
    if (document.documentElement) return mark();
    new MutationObserver((_, observer) => {
      if (!document.documentElement) return;
      mark();
      observer.disconnect();
    }).observe(document, { childList: true });
  });

/** Each preview's colours next to the token values they should resolve to. */
function previewColours(page: Page) {
  return page.evaluate(() => {
    const probe = (name: string) => {
      const i = document.createElement("i");
      i.style.color = `var(${name})`;
      document.body.append(i);
      const color = getComputedStyle(i).color;
      i.remove();
      return color;
    };
    const at = (selector: string) => document.querySelector(selector) as HTMLElement;
    const style = (selector: string) => getComputedStyle(at(selector));
    return {
      actual: {
        pulliDot: style('[data-effect="pulli-field"] [data-slot=pulli-field] span').backgroundColor,
        marqueeLogo: style('[data-effect="marquee"] [data-slot=marquee] span').backgroundColor,
        spotlight: style('[data-effect="spotlight-card"] [data-slot=spotlight-card]')
          .backgroundColor,
        // The sheen clips a gradient to the text: its first stop is the text colour.
        shimmer: style(
          '[data-effect="text-shimmer"] [data-slot=text-shimmer]',
        ).backgroundImage.match(/rgba?\([^)]*\)/)?.[0],
        ticker: style('[data-effect="number-ticker"] [data-slot=number-ticker]').color,
        caret: style('[data-effect="typewriter"] [data-slot=typewriter] [aria-hidden] > span')
          .backgroundColor,
      },
      tokens: {
        pulliDot: probe("--faint-foreground"),
        marqueeLogo: probe("--surface"),
        spotlight: probe("--surface"),
        shimmer: probe("--foreground"),
        ticker: probe("--foreground"),
        caret: probe("--accent"),
      },
    };
  });
}

test.describe("US-MOT-11 Browse effects in the gallery", () => {
  test("shows a 3-column grid of cards, each with a preview, its name, a line and its family, and no plan or price", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);
    expect(await columns(page)).toBe(3);
    await expect(page.getByTestId("effect-count")).toHaveText(`${galleryEffects.length} effects`);
    for (const effect of galleryEffects) {
      const item = card(page, effect.name);
      await expect(item.locator("[data-slot=effect-preview]")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
      await expect(item).toContainText(effect.title);
      await expect(item).toContainText(effect.description);
      await expect(item.locator("[data-slot=effect-family]")).not.toBeEmpty();
    }
    await expect(
      card(page, "marquee").locator("[data-slot=marquee] > div").first().getByText("[LOGO 1]"),
    ).toBeVisible();
    await expect(card(page, "marquee")).toContainText("[LOGO 6]");
    await expect(card(page, "typewriter").locator("[data-slot=typewriter]")).toContainText("npx");
    await expect(page.locator("main")).not.toContainText(
      /\b(pro|free|price|pricing|plan)\b|[$€£₹]/i,
      { useInnerText: true },
    );
    await expect(
      page.getByRole("link", { name: "Looking for presets? See all 22 →" }),
    ).toHaveAttribute("href", "/motion");
    // A card is one link; its preview never takes focus.
    await expect(page.locator("[data-slot=effect-preview] [tabindex='0']")).toHaveCount(0);
  });

  test("a card opens the effect's component page with its install command", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);
    await page.getByRole("link", { name: /Marquee/ }).click();
    await expect(page).toHaveURL(/\/docs\/components\/marquee$/);
    await expect(page.locator("main")).toContainText("npx kolamui add marquee");
  });

  test("plays every preview in view, each holding at most six at once", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1600 });
    await open(page);
    await expect(page.locator("[data-effect][data-playing]")).toHaveCount(6);
    await expect.poll(() => moving(card(page, "marquee"))).toBeGreaterThan(0);
    await expect.poll(() => moving(card(page, "pulli-field"))).toBeGreaterThan(0);
    await expect.poll(() => moving(card(page, "text-shimmer"))).toBeGreaterThan(0);
    await expect(card(page, "number-ticker").locator("[data-slot=number-ticker]")).toContainText(
      "1,284",
    );
  });

  test("stops the previews once they leave the screen", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1600 });
    await open(page);
    await expect.poll(() => moving(card(page, "marquee"))).toBeGreaterThan(0);
    await page.evaluate(() => {
      document.querySelector("main")?.style.setProperty("padding-bottom", "400vh");
      window.scrollTo(0, document.documentElement.scrollHeight);
    });
    await expect(page.locator("[data-effect][data-playing]")).toHaveCount(0);
    for (const effect of galleryEffects) {
      await expect.poll(() => moving(card(page, effect.name)), effect.name).toBe(0);
    }
  });

  test("uses the dark token values when the site turns dark", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1600 });
    await page.emulateMedia({ colorScheme: "light" });
    await open(page);
    // The pulli dots flash accent as the wave passes, so each reading waits for them at rest.
    const light = await previewColours(page);
    await expect.poll(async () => (await previewColours(page)).actual).toEqual(light.tokens);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect.poll(async () => (await previewColours(page)).tokens).not.toEqual(light.tokens);
    const dark = await previewColours(page);
    await expect.poll(async () => (await previewColours(page)).actual).toEqual(dark.tokens);
    expect(dark.tokens.ticker).not.toBe(light.tokens.ticker);
  });

  test("shows every preview as a still frame with reduced motion", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1600 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await page.waitForLoadState("networkidle");
    await expect.poll(() => moving(page.locator("main"))).toBe(0);
    await expect(card(page, "typewriter").locator("[data-slot=typewriter]")).toHaveAttribute(
      "data-still",
      "",
    );
    await expect(card(page, "typewriter").locator("[data-slot=typewriter]")).toContainText("npx");
    await expect(
      card(page, "number-ticker").locator("[data-slot=number-ticker] > [aria-hidden]"),
    ).toHaveText("1,284");
    await expect(previews(page).locator("[data-still]")).toHaveCount(galleryEffects.length);
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("shows one column, and a preview starts only once half of it shows", async ({ page }) => {
      await open(page);
      expect(await columns(page)).toBe(1);
      const preview = card(page, "spotlight-card").locator("[data-slot=effect-preview]");
      /** Scrolls so that `share` of the preview shows at the bottom of the screen. */
      const reveal = (share: number) =>
        preview.evaluate((element, share) => {
          const box = element.getBoundingClientRect();
          const top = box.top + window.scrollY;
          window.scrollTo(0, top - window.innerHeight + box.height * share);
        }, share);
      await reveal(0.3);
      await expect(card(page, "spotlight-card")).not.toHaveAttribute("data-playing");
      await expect(preview.locator("[data-slot=spotlight-card]")).toHaveAttribute("data-still", "");
      await reveal(0.7);
      await expect(card(page, "spotlight-card")).toHaveAttribute("data-playing", "");
      await expect(preview.locator("[data-slot=spotlight-card]")).not.toHaveAttribute("data-still");
    });
  });

  for (const look of ["light", "dark", "high-contrast"] as const) {
    for (const width of [1440, 390]) {
      test(`has no axe violations (${look}, ${width} px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        if (look === "high-contrast") await highContrast(page);
        await page.emulateMedia({ colorScheme: look === "dark" ? "dark" : "light" });
        await open(page);
        await card(page, "marquee").focus();
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations).toEqual([]);
      });
    }
  }
});
