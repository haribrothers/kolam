import AxeBuilder from "@axe-core/playwright";
import { motionPresets } from "@kolamui/motion";
import { tokens } from "@kolamui/tokens";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { galleryPresets } from "../src/lib/motion-gallery";

const presets = galleryPresets(motionPresets, tokens);

async function open(page: Page) {
  await page.goto("/motion");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Motion presets");
  await expect(page.getByTestId("preset-card")).toHaveCount(22);
}

const card = (page: Page, preset: string) => page.locator(`[data-preset="${preset}"]`);
const scene = (locator: Locator) => locator.locator("[data-slot=preset-preview]");

/** The real words each scene shows; everything else in it is grey bars. */
const sceneWords: Record<string, string[]> = {
  fade: ["Download as CSV", "Export"],
  "fade-up": ["Theme published"],
  "slide-in-right": ["Settings", "Save"],
  "slide-in": ["Projects"],
  "scale-in": ["Rename", "Duplicate", "Delete"],
  pop: ["3"],
  "blur-in": ["Meet Kolam"],
  reveal: ["Weekly visits"],
  "flip-in": ["Active users", "2,418"],
  "tilt-in": ["Themes"],
  "fade-out": ["Theme published"],
  "scale-out": ["Rename", "Duplicate", "Delete"],
  "slide-out": ["Settings", "Save"],
  "stagger-list": [],
  collapse: ["Can I use my own fonts?", "How do I add a theme?", "Does it work with RTL?"],
  flip: ["Monthly", "$24"],
  shake: ["Sign in", "Wrong password", "Sign in"],
  wiggle: ["New"],
  highlight: ["$1,284"],
  "pulse-ring": ["Live"],
  shimmer: [],
  trace: ["No projects yet", "New project"],
};

/** The words in a scene, one per element that holds text of its own. */
function words(locator: Locator) {
  return locator.evaluate((element) =>
    [...element.querySelectorAll<HTMLElement>("*")]
      .filter((node) => [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE))
      .map((node) => node.textContent?.trim() ?? "")
      .filter(
        (text) => text !== "" && text !== "⋯" && text !== "+" && text !== "−" && !/^•+$/.test(text),
      ),
  );
}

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

/** The preset playing on a card's scene, its play number and its running animations. */
function playback(locator: Locator) {
  return scene(locator).evaluate((element) => {
    const shape = element.querySelector<HTMLElement>("[data-motion]");
    return {
      play: Number(element.dataset.play),
      preset: shape?.dataset.motion ?? null,
      running: shape
        ? shape
            .getAnimations({ subtree: true })
            .filter((animation) => animation.playState === "running")
            .map((animation) => animation.effect?.getComputedTiming().iterations)
        : [],
    };
  });
}

/** How many columns the card grid has. */
const columns = (page: Page) =>
  page
    .getByTestId("preset-card")
    .first()
    .evaluate(
      (element) =>
        getComputedStyle(element.closest("ul") as HTMLElement).gridTemplateColumns.split(" ")
          .length,
    );

/** Names of the cards on show, in order. */
const shownNames = (page: Page) =>
  page.getByTestId("preset-card").evaluateAll((cards) => cards.map((c) => c.dataset.preset));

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

/** Scene colours next to the token values they should resolve to. */
function sceneColours(page: Page) {
  return page.evaluate(() => {
    const probe = (name: string) => {
      const i = document.createElement("i");
      i.style.color = `var(${name})`;
      document.body.append(i);
      const color = getComputedStyle(i).color;
      i.remove();
      return color;
    };
    const style = (selector: string) =>
      getComputedStyle(document.querySelector(selector) as HTMLElement);
    return {
      actual: {
        toast: style('[data-preset="fade-up"] [data-moving]').backgroundColor,
        headline: style('[data-preset="blur-in"] [data-moving]').color,
        window: style('[data-preset="fade"] [data-slot=preset-preview] > div > div')
          .backgroundColor,
        chip: style('[data-preset="wiggle"] [data-moving]').backgroundColor,
      },
      tokens: {
        toast: probe("--popover"),
        headline: probe("--foreground"),
        window: probe("--surface"),
        chip: probe("--warning-subtle"),
      },
    };
  });
}

test.describe("US-MOT-06", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows 22 cards with name, category, description and timing; flip, flip-in and tilt-in are 3D", async ({
    page,
  }) => {
    await open(page);
    expect(await shownNames(page)).toEqual(Object.keys(motionPresets));
    for (const preset of presets) {
      const item = card(page, preset.name);
      await expect(item.getByText(preset.name, { exact: true })).toBeVisible();
      await expect(item.locator("[data-slot=preset-group]")).toHaveText(
        preset.group.replace(/^./, (c) => c.toUpperCase()),
      );
      await expect(item.getByText(preset.description)).toBeVisible();
      await expect(item.locator("[data-slot=preset-timing]")).toHaveText(preset.timing);
    }
    await expect(card(page, "fade").locator("[data-slot=preset-timing]")).toHaveText(
      "200ms · ease-enter",
    );
    await expect(card(page, "fade-out").locator("[data-slot=preset-timing]")).toHaveText(
      "150ms · ease-exit",
    );
    const tagged = await page
      .getByTestId("preset-card")
      .filter({ has: page.getByText("3D", { exact: true }) })
      .evaluateAll((cards) => cards.map((c) => c.dataset.preset));
    expect(tagged.sort()).toEqual(["flip", "flip-in", "tilt-in"]);
    await expect(page.getByRole("main")).toContainText("Hover a card to see it where it’s used.");
  });

  test("lays the cards out 4 across, 2 under 1024 px and 1 under 640 px, each scene 4:3", async ({
    page,
  }) => {
    await open(page);
    expect(await columns(page)).toBe(4);
    const box = await scene(card(page, "fade")).boundingBox();
    expect((box?.width ?? 0) / (box?.height ?? 1)).toBeCloseTo(4 / 3, 1);
    await page.setViewportSize({ width: 1000, height: 900 });
    await expect.poll(() => columns(page)).toBe(2);
    await page.setViewportSize({ width: 600, height: 900 });
    await expect.poll(() => columns(page)).toBe(1);
  });

  test("shows each preset in a scene of the shared app, with real words only on what moves", async ({
    page,
  }) => {
    await open(page);
    for (const preset of presets) {
      const preview = scene(card(page, preset.name));
      await expect(preview).toHaveAttribute("aria-hidden", "true");
      await expect(preview).toHaveAttribute("inert", "");
      await expect(preview).toHaveAttribute("data-scene", preset.name);
      await expect(preview.locator("[data-moving]").first()).toBeAttached();
      expect((await words(preview)).sort(), preset.name).toEqual(
        [...(sceneWords[preset.name] ?? [])].sort(),
      );
    }
    // A card is one link to the preset's page; nothing in its scene takes focus.
    for (const preset of presets) {
      await expect(card(page, preset.name)).toHaveAttribute("href", `/motion/${preset.name}`);
    }
    await expect(
      page.locator("[data-slot=preset-preview] a, [data-slot=preset-preview] button"),
    ).toHaveCount(0);
  });

  test("rests on each scene's poster frame: nothing plays on load", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 2600 });
    await open(page);
    await page.waitForLoadState("networkidle");
    await page.mouse.move(2, 2);
    await page.waitForTimeout(300);
    await expect(page.locator("[data-preset][data-playing]")).toHaveCount(0);
    await expect(page.locator("[data-slot=preset-preview] [data-motion]")).toHaveCount(0);
    await expect.poll(() => moving(page.locator("main"))).toBe(0);
    // An enter preset rests in place, an exit before it leaves.
    await expect(card(page, "fade").getByText("Download as CSV")).toBeVisible();
    await expect(card(page, "fade-out").getByText("Theme published")).toBeVisible();
    await expect(card(page, "slide-out").getByText("Settings")).toBeVisible();
  });

  test("hovered, a card plays its preset, pauses and plays it again until the pointer leaves", async ({
    page,
  }) => {
    await open(page);
    const menu = card(page, "scale-in");
    await menu.hover();
    await expect(menu).toHaveAttribute("data-playing", "");
    await expect.poll(() => playback(menu)).toMatchObject({ preset: "scale-in", play: 1 });
    // It plays once, holds the end, then plays again.
    await expect.poll(() => playback(menu)).toMatchObject({ play: 1, running: [] });
    await expect
      .poll(async () => (await playback(menu)).play, { timeout: 4000, intervals: [100] })
      .toBeGreaterThanOrEqual(2);
    await expect
      .poll(async () => (await playback(menu)).play, { timeout: 4000, intervals: [100] })
      .toBeGreaterThanOrEqual(3);

    await page.getByRole("heading", { level: 1 }).hover();
    await expect(menu).not.toHaveAttribute("data-playing");
    await expect.poll(() => playback(menu)).toMatchObject({ play: 0, preset: null });
    await expect(menu.getByText("Rename")).toBeVisible();
  });

  test("focused, a card plays its preset over and over", async ({ page }) => {
    await open(page);
    const first = card(page, "fade");
    for (let press = 0; press < 40; press++) {
      await page.keyboard.press("Tab");
      if (await first.evaluate((element) => element === document.activeElement)) break;
    }
    await expect(first).toBeFocused();
    await expect(first).toHaveAttribute("data-playing", "");
    await expect.poll(() => playback(first)).toMatchObject({ preset: "fade" });
    await expect
      .poll(async () => (await playback(first)).play, { timeout: 4000, intervals: [100] })
      .toBeGreaterThanOrEqual(2);

    await page.keyboard.press("Tab");
    const second = card(page, "fade-up");
    await expect(second).toBeFocused();
    await expect.poll(() => playback(second)).toMatchObject({ preset: "fade-up" });
    await expect(first).not.toHaveAttribute("data-playing");
    await expect.poll(() => playback(first)).toMatchObject({ play: 0, preset: null });
  });

  test("an exit preset leaves, stays gone a moment and comes back", async ({ page }) => {
    await open(page);
    const toast = card(page, "fade-out");
    await toast.hover();
    await expect.poll(() => playback(toast)).toMatchObject({ preset: "fade-out", play: 1 });
    // Gone: the toast has faded out and stays hidden.
    await expect
      .poll(() =>
        scene(toast)
          .locator("[data-moving]")
          .evaluate((element) => getComputedStyle(element).opacity),
      )
      .toBe("0");
    // Back: the poster's toast, then it leaves again.
    await expect
      .poll(async () => (await playback(toast)).play, { timeout: 3000, intervals: [100] })
      .toBeGreaterThanOrEqual(0);
    await expect(toast.getByText("Theme published")).toBeVisible();
    await expect
      .poll(async () => (await playback(toast)).play, { timeout: 3000, intervals: [100] })
      .toBeGreaterThanOrEqual(2);
  });

  test("a loop plays only while its card is hovered or focused", async ({ page }) => {
    await open(page);
    await card(page, "pulse-ring").hover();
    await expect
      .poll(() => playback(card(page, "pulse-ring")))
      .toMatchObject({ preset: "pulse-ring", running: [Number.POSITIVE_INFINITY] });
    await page.mouse.move(5, 5);
    await expect.poll(() => playback(card(page, "pulse-ring"))).toMatchObject({ preset: null });

    await card(page, "shimmer").focus();
    await expect
      .poll(() => playback(card(page, "shimmer")))
      .toMatchObject({ preset: "shimmer", running: [Number.POSITIVE_INFINITY] });
    await card(page, "shimmer").blur();
    await expect.poll(() => playback(card(page, "shimmer"))).toMatchObject({ preset: null });
  });

  test("the JavaScript presets play through Motion too: pop's badge and flip's plan card", async ({
    page,
  }) => {
    await open(page);
    const plan = card(page, "flip");
    await plan.hover();
    await expect.poll(() => playback(plan)).toMatchObject({ preset: "flip" });
    await expect(plan.getByText("$240")).toBeAttached();
    // Turned to its back face once Motion has played it.
    await expect
      .poll(() =>
        scene(plan)
          .locator("[data-motion]")
          .evaluate((element) => element.style.transform),
      )
      .toContain("rotateY(180deg)");

    const badge = card(page, "pop");
    await badge.hover();
    await expect.poll(() => playback(badge)).toMatchObject({ preset: "pop" });
  });

  test("slide-in comes from the start edge: the right one in a right-to-left page", async ({
    page,
  }) => {
    await open(page);
    await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
    const drawer = card(page, "slide-in");
    const box = await scene(drawer).locator("[data-moving]").boundingBox();
    // At rest the drawer sits against the app window's right edge.
    const gap = await scene(drawer).evaluate((element) => {
      const window = element.querySelector(":scope > div > div") as HTMLElement;
      const drawer = element.querySelector("[data-moving]") as HTMLElement;
      return window.getBoundingClientRect().right - drawer.getBoundingClientRect().right;
    });
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThan(3);
    await drawer.hover();
    await expect.poll(() => playback(drawer)).toMatchObject({ preset: "slide-in" });
    // Its first frame is off to the right.
    const start = await scene(drawer)
      .locator("[data-motion]")
      .evaluate((element) => {
        const [animation] = element.getAnimations();
        animation?.pause();
        if (animation) animation.currentTime = 0;
        return element.getBoundingClientRect().x;
      });
    expect(start).toBeGreaterThan((box?.x ?? 0) + 20);
  });

  test("Enter on a focused card opens that preset's page", async ({ page }) => {
    await open(page);
    await card(page, "wiggle").focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/motion\/wiggle$/);
  });

  test('"Open the playground" opens the first preset\'s page', async ({ page }) => {
    await open(page);
    const button = page.getByRole("link", { name: "Open the playground" });
    await expect(button).toHaveAttribute("href", "/motion/fade-up");
  });

  test("a card scrolled off screen stops its preview", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 600 });
    await open(page);
    const ring = card(page, "pulse-ring");
    await ring.focus();
    await expect.poll(() => playback(ring)).toMatchObject({ running: [Number.POSITIVE_INFINITY] });
    await page.evaluate(() => {
      document.querySelector("main")?.style.setProperty("padding-bottom", "400vh");
      window.scrollTo(0, document.documentElement.scrollHeight);
    });
    await expect
      .poll(() => ring.evaluate((el) => el.getBoundingClientRect().bottom < 0))
      .toBe(true);
    await expect.poll(() => playback(ring)).toMatchObject({ play: 0, preset: null });
    await expect(ring).toBeFocused();
  });

  test("uses the dark token values when the site turns dark", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await open(page);
    const light = await sceneColours(page);
    expect(light.actual).toEqual(light.tokens);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect.poll(async () => (await sceneColours(page)).tokens).not.toEqual(light.tokens);
    const dark = await sceneColours(page);
    expect(dark.actual).toEqual(dark.tokens);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("a card stays on its poster frame, hovered or focused", async ({ page }) => {
      await open(page);
      await page.waitForLoadState("networkidle");
      await card(page, "fade-up").hover();
      await card(page, "shake").focus();
      await page.waitForTimeout(500);
      await expect(page.locator("[data-preset][data-playing]")).toHaveCount(0);
      await expect(page.locator("[data-slot=preset-preview] [data-motion]")).toHaveCount(0);
      await expect.poll(() => moving(page.locator("main"))).toBe(0);
      await expect(card(page, "fade-up").getByText("Theme published")).toBeVisible();
    });
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("shows one column, and a scene plays once when half of it shows, then holds its poster", async ({
      page,
    }) => {
      await open(page);
      expect(await columns(page)).toBe(1);
      const item = card(page, "scale-in");
      const preview = scene(item);
      /** Scrolls so that `share` of the preview shows at the bottom of the screen. */
      const reveal = (share: number) =>
        preview.evaluate((element, share) => {
          const box = element.getBoundingClientRect();
          const top = box.top + window.scrollY;
          window.scrollTo(0, top - window.innerHeight + box.height * share);
        }, share);
      await reveal(0.3);
      await page.waitForTimeout(300);
      await expect(item).not.toHaveAttribute("data-playing");
      await expect.poll(() => playback(item)).toMatchObject({ play: 0 });
      await reveal(0.7);
      await expect(item).toHaveAttribute("data-playing", "");
      await expect.poll(() => playback(item)).toMatchObject({ preset: "scale-in", play: 1 });
      // One play, then the poster though it still shows; it never plays a second time.
      await expect(item).not.toHaveAttribute("data-playing", { timeout: 4000 });
      await expect.poll(() => playback(item)).toMatchObject({ play: 0, preset: null });
      await page.waitForTimeout(1500);
      await expect.poll(() => playback(item)).toMatchObject({ play: 0 });
    });
  });

  for (const look of ["light", "dark", "high-contrast"] as const) {
    for (const width of [1440, 390]) {
      test(`has no axe violations (${look}, ${width} px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        if (look === "high-contrast") await highContrast(page);
        await page.emulateMedia({ colorScheme: look === "dark" ? "dark" : "light" });
        await open(page);
        await card(page, "trace").focus();
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations).toEqual([]);
      });
    }
  }
});
