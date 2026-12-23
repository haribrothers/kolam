import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";
import {
  effectHref,
  galleryEffects as everyEffect,
  galleryEffectsOn,
} from "../src/lib/effects-gallery";
import { libraryPages } from "../src/lib/motion-library";

/** The cards of the Effects page. Backgrounds and Interactions have theirs on their own pages. */
const galleryEffects = galleryEffectsOn("effects");

async function open(page: Page) {
  await page.goto("/effects");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Effects");
  await expect(page.getByTestId("effect-card")).toHaveCount(galleryEffects.length);
}

const card = (page: Page, name: string) => page.locator(`[data-effect="${name}"]`);
/** The card's link, which covers all of it. The scene's own links are out of reach. */
const cardLink = (page: Page, name: string) => card(page, name).getByRole("link");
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

/** The scenes whose effects all hold their still frame. */
const stillScenes = (page: Page) =>
  page.evaluate(
    (names) => {
      const scenes = [...document.querySelectorAll<HTMLElement>("[data-slot=effect-preview]")];
      return scenes
        .filter((scene) => {
          const effects = names.flatMap((name) => [
            ...scene.querySelectorAll(`[data-slot="${name}"], [data-card="${name}"]`),
          ]);
          // Text that would look like any headline once it has played is held part way through.
          const stopped = (effect: Element) => {
            const moves = effect.getAnimations({ subtree: true });
            return moves.length > 0 && moves.every((move) => move.playState === "paused");
          };
          // Essential motion (the spinner) keeps going with reduced motion, so the poster pauses it.
          const held = (effect: Element) =>
            effect.hasAttribute("data-still") ||
            (effect.hasAttribute("data-motion-essential") && effect.closest("[data-poster]")) ||
            stopped(effect);
          return effects.length > 0 && effects.every(held);
        })
        .map((scene) => scene.dataset.scene);
    },
    galleryEffects.map((effect) => effect.name),
  );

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
        marqueeLogo: style('[data-effect="marquee"] [data-slot=marquee] [data-slot=wordmark]')
          .color,
        glow: style('[data-effect="glow-card"] [data-slot=glow-card]').backgroundColor,
        // At its poster the headline is plain text, without the sheen.
        shimmer: style('[data-effect="text-shimmer"] [data-slot=text-shimmer]').color,
        roll: style('[data-effect="number-roll"] [data-slot=number-roll]').color,
        caret: style('[data-effect="typewriter"] [data-slot=typewriter] [aria-hidden] > span')
          .backgroundColor,
      },
      tokens: {
        marqueeLogo: probe("--muted-foreground"),
        glow: probe("--surface"),
        shimmer: probe("--foreground"),
        roll: probe("--foreground"),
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
    await expect(card(page, "marquee")).toContainText("Trusted by");
    await expect(
      card(page, "marquee")
        .locator("[data-slot=marquee] > div > div")
        .first()
        .getByText("Saffron Cafe"),
    ).toBeVisible();
    await expect(card(page, "marquee")).toContainText("Indigo Labs");
    await expect(card(page, "typewriter").locator("[data-slot=typewriter]")).toContainText("npx");
    // The scenes are made-up pages (one prices a plan); the gallery itself names no plan or price.
    const pageText = await page.evaluate(() => {
      const main = document.querySelector("main")?.cloneNode(true) as HTMLElement;
      for (const scene of main.querySelectorAll("[data-slot=effect-preview]")) scene.remove();
      return main.textContent ?? "";
    });
    expect(pageText).not.toMatch(/\b(pro|free|price|pricing|plan)\b|[$€£₹]/i);
    await expect(
      page.getByRole("link", { name: "Looking for presets? See all 22 →" }),
    ).toHaveAttribute("href", "/motion");
    // A card is one link; its preview never takes focus.
    await expect(
      page.locator("[data-slot=effect-preview]:not([inert]) [tabindex='0']"),
    ).toHaveCount(0);
  });

  test("a card opens the effect's own page with its install command", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);
    for (const effect of galleryEffects) {
      // The whole card is the link.
      await expect(cardLink(page, effect.name)).toHaveAttribute("href", `/effects/${effect.name}`);
    }
    await card(page, "marquee").click();
    await expect(page).toHaveURL(/\/effects\/marquee$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Marquee");
    await expect(page.locator("main")).toContainText("npx kolamui add marquee");
  });

  test.describe("an effect's page", () => {
    test.use({ viewport: { width: 1440, height: 900 } });

    test("sits under Effects: the breadcrumb leads back to the gallery and the header marks Animation", async ({
      page,
    }) => {
      await page.goto("/effects/marquee");
      const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
      await expect(breadcrumb.getByRole("listitem")).toHaveText(["Effects", "Carousels"]);
      await expect(breadcrumb.getByRole("link", { name: "Effects" })).toHaveAttribute(
        "href",
        "/effects",
      );
      const header = page.getByRole("banner").getByRole("navigation", { name: "Main" });
      // Effects sits in the Animation menu: the header marks that group as the current one.
      await expect(header.getByRole("button", { name: "Animation" })).toHaveAttribute(
        "data-current",
      );
      await expect(header.getByRole("link", { name: "Components" })).not.toHaveAttribute(
        "aria-current",
      );
      // The effect page: its playground, then install, reduced motion, props, accessibility.
      await expect(page.getByTestId("effect-playground")).toBeVisible();
      for (const heading of [
        "Installation",
        "Reduced motion",
        "Props",
        "Accessibility",
        "Related",
      ]) {
        await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
      }
      await breadcrumb.getByRole("link", { name: "Effects" }).click();
      await expect(page).toHaveURL(/\/effects$/);
    });

    test("lists the effects in its menu, not the components", async ({ page }) => {
      await page.goto("/effects/typewriter");
      const menu = page.getByRole("navigation", { name: "Effects" });
      await expect(menu.getByRole("link", { name: "All effects" })).toHaveAttribute(
        "href",
        "/effects",
      );
      // Each family opens to its effects; the page's own family starts open.
      const shown = libraryPages.effects.families.filter(({ id }) =>
        galleryEffects.some(({ family }) => family === id),
      );
      for (const { label } of shown) {
        const group = menu.getByRole("button", { name: label });
        await expect(async () => {
          if ((await group.getAttribute("aria-expanded")) === "false") await group.click();
          await expect(group).toHaveAttribute("aria-expanded", "true", { timeout: 500 });
        }).toPass();
      }
      const links = menu.getByRole("link").filter({ hasNotText: "All effects" });
      await expect(links).toHaveCount(galleryEffects.length);
      for (const effect of galleryEffects) {
        await expect(menu.getByRole("link", { name: effect.title, exact: true })).toHaveAttribute(
          "href",
          `/effects/${effect.name}`,
        );
      }
      await expect(menu.getByRole("link", { name: "Typewriter" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await expect(page.getByRole("navigation", { name: "Components" })).toHaveCount(0);
      await expect(menu.getByRole("link", { name: "Button", exact: true })).toHaveCount(0);
    });

    test("is no longer served under the components", async ({ request }) => {
      for (const effect of everyEffect) {
        expect((await request.get(`/docs/components/${effect.name}`)).status(), effect.name).toBe(
          404,
        );
        expect((await request.get(effectHref(effect))).status(), effect.name).toBe(200);
      }
      expect((await request.get("/effects/no-such-effect")).status()).toBe(404);
    });

    test("stays out of the component index and the component menu", async ({ page }) => {
      await page.goto("/docs/components");
      for (const effect of everyEffect) {
        await expect(
          page.locator(`[data-testid=component-card][data-name="${effect.name}"]`),
        ).toHaveCount(0);
      }
      await page.goto("/docs/components/button");
      const menu = page.getByRole("navigation", { name: "Components" });
      await expect(menu.getByRole("link", { name: "Button", exact: true })).toBeVisible();
      for (const effect of everyEffect) {
        await expect(menu.getByRole("link", { name: effect.title, exact: true })).toHaveCount(0);
      }
      await expect(page.locator(`a[href^="/effects/"]`)).toHaveCount(0);
    });

    test("is found by search at its own page, under Effects", async ({ page }) => {
      await page.goto("/docs/installation");
      await page.keyboard.press("ControlOrMeta+k");
      const dialog = page.getByRole("dialog", { name: "Search Kolam" });
      await dialog.getByRole("combobox").fill("marquee");
      const option = dialog.getByRole("option", { name: /Marquee/ }).first();
      await expect(option).toContainText("Effects / Carousels");
      await option.click();
      await expect(page).toHaveURL(/\/effects\/marquee$/);
    });
  });

  test("shows each scene's poster frame at rest: the effect's final, still state", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1600 });
    await open(page);
    await page.waitForLoadState("networkidle");
    for (const effect of galleryEffects) {
      await expect(previews(page).and(page.locator(`[data-scene="${effect.name}"]`))).toHaveCount(
        1,
      );
    }
    await expect(page.locator("[data-effect][data-playing]")).toHaveCount(0);
    await expect.poll(() => stillScenes(page)).toEqual(galleryEffects.map((effect) => effect.name));
    await expect.poll(() => moving(page.locator("main"))).toBe(0);
    await expect(card(page, "number-roll").locator("[data-slot=number-roll]")).toContainText(
      "1,284",
    );
    await expect(card(page, "typewriter").locator("[data-slot=typewriter]")).toContainText(
      "npx kolamui add marquee",
    );
  });

  test("plays a scene while its card is hovered, and leaving brings the poster back", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1600 });
    await open(page);
    const marquee = card(page, "marquee");
    await marquee.hover();
    await expect(marquee).toHaveAttribute("data-playing", "");
    await expect(page.locator("[data-effect][data-playing]")).toHaveCount(1);
    await expect(marquee.locator("[data-slot=marquee]")).not.toHaveAttribute("data-still");
    await expect.poll(() => moving(marquee)).toBeGreaterThan(0);

    await page.getByRole("heading", { level: 1 }).hover();
    await expect(marquee).not.toHaveAttribute("data-playing");
    await expect(marquee.locator("[data-slot=marquee]")).toHaveAttribute("data-still", "");
    await expect.poll(() => moving(marquee)).toBe(0);

    const typewriter = card(page, "typewriter");
    await typewriter.hover();
    await expect.poll(() => moving(typewriter)).toBeGreaterThan(0);
    const shimmer = card(page, "text-shimmer");
    await shimmer.hover();
    await expect(typewriter).not.toHaveAttribute("data-playing");
    await expect.poll(() => moving(shimmer)).toBeGreaterThan(0);
  });

  test("plays a scene while its card has keyboard focus", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1600 });
    await open(page);
    const first = card(page, galleryEffects[0]?.name as string);
    const firstLink = first.getByRole("link");
    // Tab through the page to the first card.
    for (let press = 0; press < 40; press++) {
      await page.keyboard.press("Tab");
      if (await firstLink.evaluate((element) => element === document.activeElement)) break;
    }
    await expect(firstLink).toBeFocused();
    await expect(first).toHaveAttribute("data-playing", "");
    await expect.poll(() => moving(first)).toBeGreaterThan(0);

    await page.keyboard.press("Tab");
    const second = card(page, galleryEffects[1]?.name as string);
    await expect(second.getByRole("link")).toBeFocused();
    await expect(second).toHaveAttribute("data-playing", "");
    await expect(first).not.toHaveAttribute("data-playing");
    await expect(first.locator("[data-slot=marquee]")).toHaveAttribute("data-still", "");
  });

  test("stops a scene once it leaves the screen", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1600 });
    await open(page);
    const marquee = card(page, "marquee");
    await marquee.getByRole("link").focus();
    await expect.poll(() => moving(marquee)).toBeGreaterThan(0);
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
    const light = await previewColours(page);
    await expect.poll(async () => (await previewColours(page)).actual).toEqual(light.tokens);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect.poll(async () => (await previewColours(page)).tokens).not.toEqual(light.tokens);
    const dark = await previewColours(page);
    await expect.poll(async () => (await previewColours(page)).actual).toEqual(dark.tokens);
    expect(dark.tokens.roll).not.toBe(light.tokens.roll);
  });

  test("holds every scene at its poster with reduced motion, even hovered or focused", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1600 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await page.waitForLoadState("networkidle");
    await card(page, "marquee").hover();
    await cardLink(page, "text-shimmer").focus();
    await page.waitForTimeout(300);
    await expect(page.locator("[data-effect][data-playing]")).toHaveCount(0);
    await expect.poll(() => moving(page.locator("main"))).toBe(0);
    await expect(card(page, "typewriter").locator("[data-slot=typewriter]")).toHaveAttribute(
      "data-still",
      "",
    );
    await expect(card(page, "typewriter").locator("[data-slot=typewriter]")).toContainText("npx");
    await expect(
      card(page, "number-roll").locator("[data-slot=number-roll] > [aria-hidden]"),
    ).toHaveText("1,284");
    await expect.poll(() => stillScenes(page)).toEqual(galleryEffects.map((effect) => effect.name));
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("shows one column, and a scene plays once only after half of it shows", async ({
      page,
    }) => {
      await open(page);
      expect(await columns(page)).toBe(1);
      const preview = card(page, "glow-card").locator("[data-slot=effect-preview]");
      /** Scrolls so that `share` of the preview shows at the bottom of the screen. */
      const reveal = (share: number) =>
        preview.evaluate((element, share) => {
          const box = element.getBoundingClientRect();
          const top = box.top + window.scrollY;
          window.scrollTo(0, top - window.innerHeight + box.height * share);
        }, share);
      await reveal(0.3);
      await expect(card(page, "glow-card")).not.toHaveAttribute("data-playing");
      await expect(preview.locator("[data-slot=glow-card]").first()).toHaveAttribute(
        "data-still",
        "",
      );
      await reveal(0.7);
      await expect(card(page, "glow-card")).toHaveAttribute("data-playing", "");
      await expect(preview.locator("[data-slot=glow-card]").first()).not.toHaveAttribute(
        "data-still",
      );
      // One pass, then it holds its poster though it still shows.
      await expect(card(page, "glow-card")).not.toHaveAttribute("data-playing", {
        timeout: 6000,
      });
      await expect(preview.locator("[data-slot=glow-card]").first()).toHaveAttribute(
        "data-still",
        "",
      );
    });
  });

  for (const look of ["light", "dark", "high-contrast"] as const) {
    for (const width of [1440, 390]) {
      test(`has no axe violations (${look}, ${width} px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        if (look === "high-contrast") await highContrast(page);
        await page.emulateMedia({ colorScheme: look === "dark" ? "dark" : "light" });
        await open(page);
        await cardLink(page, "marquee").focus();
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations).toEqual([]);
      });
    }
  }
});
