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

/** The animation the card's preview plays, or null while it sits still. */
function preview(locator: Locator) {
  return locator.evaluate((element) => {
    const shape = element.querySelector<HTMLElement>("[data-playing][data-motion]");
    if (!shape) return null;
    const running = shape
      .getAnimations({ subtree: true })
      .filter((animation) => animation.playState === "running")
      .map((animation) => animation.effect?.getComputedTiming().iterations);
    return { name: getComputedStyle(shape).animationName, running };
  });
}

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
  });

  test("the chips filter by group: Attention and Exit", async ({ page }) => {
    await open(page);
    const chips = page.getByRole("group", { name: "Filter presets" }).getByRole("button");
    await expect(chips).toHaveText(["All", "Enter", "Exit", "Layout", "Attention", "Kolam"]);
    await chips.filter({ hasText: "Attention" }).click();
    expect(await shownNames(page)).toEqual([
      "shake",
      "wiggle",
      "highlight",
      "pulse-ring",
      "shimmer",
    ]);
    await chips.filter({ hasText: "Exit" }).click();
    expect(await shownNames(page)).toEqual(["fade-out", "scale-out", "slide-out"]);
    await chips.filter({ hasText: "All" }).click();
    await expect(page.getByTestId("preset-card")).toHaveCount(22);
  });

  test("nothing plays on load; a card plays its preset once when hovered or focused", async ({
    page,
  }) => {
    await open(page);
    await page.waitForTimeout(300);
    for (const name of ["fade-up", "scale-in", "trace"]) {
      expect(await preview(card(page, name)), name).toBeNull();
    }
    await card(page, "fade-up").hover();
    await expect.poll(() => preview(card(page, "fade-up"))).toMatchObject({ name: "k-fade-up" });
    // It plays once: the animation finishes and nothing keeps running.
    await expect.poll(() => preview(card(page, "fade-up"))).toMatchObject({ running: [] });

    await card(page, "scale-in").focus();
    await expect.poll(() => preview(card(page, "scale-in"))).toMatchObject({ name: "k-scale-in" });
  });

  test("a loop plays only while its card is hovered or focused", async ({ page }) => {
    await open(page);
    await card(page, "pulse-ring").hover();
    await expect
      .poll(() => preview(card(page, "pulse-ring")))
      .toMatchObject({ running: [Number.POSITIVE_INFINITY] });
    await page.mouse.move(5, 5);
    await expect.poll(() => preview(card(page, "pulse-ring"))).toBeNull();

    await card(page, "shimmer").focus();
    await expect
      .poll(() => preview(card(page, "shimmer")))
      .toMatchObject({ running: [Number.POSITIVE_INFINITY] });
    await card(page, "shimmer").blur();
    await expect.poll(() => preview(card(page, "shimmer"))).toBeNull();
  });

  test("Enter on a focused card opens the playground with that preset", async ({ page }) => {
    await open(page);
    await card(page, "wiggle").focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/motion\/playground\?preset=wiggle$/);
  });

  test('"Open the playground" opens the playground', async ({ page }) => {
    await open(page);
    const button = page.getByRole("link", { name: "Open the playground" });
    await expect(button).toHaveAttribute("href", "/motion/playground");
  });

  test("a card scrolled off screen stops its preview", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 600 });
    await open(page);
    const ring = card(page, "pulse-ring");
    await ring.focus();
    await expect.poll(() => preview(ring)).toMatchObject({ running: [Number.POSITIVE_INFINITY] });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect
      .poll(() => ring.evaluate((el) => el.getBoundingClientRect().bottom < 0))
      .toBe(true);
    await expect.poll(() => preview(ring)).toBeNull();
    await expect(ring).toBeFocused();
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("a card plays the reduced form: a short fade", async ({ page }) => {
      await open(page);
      await card(page, "fade-up").hover();
      await expect.poll(() => preview(card(page, "fade-up"))).toMatchObject({ name: "k-fade" });
      const duration = await card(page, "fade-up")
        .locator("[data-playing][data-motion]")
        .evaluate((el) => getComputedStyle(el).animationDuration);
      expect(duration).toBe("0.12s");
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
