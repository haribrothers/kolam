import { expect, type Locator, type Page, test } from "@playwright/test";
import { expectCode, pickStyle, toggleReducedMotion } from "./support/animation-playground";

const playground = (page: Page) => page.getByTestId("effect-playground");
const stage = (page: Page) => page.getByTestId("playground-stage");
const button = (page: Page, name: string | RegExp) =>
  stage(page).getByRole("button", { name, exact: typeof name === "string" });
const inks = (page: Page) => page.locator('[data-slot="ripple-ink"]');
const toggle = (page: Page, name: string) => page.getByRole("switch", { name });

async function openRipple(page: Page) {
  await page.goto("/interactions/ripple");
  await expect(playground(page)).toBeVisible();
  // Hydrated: the effect is installed once the playground says it is on.
  await expect(playground(page)).toHaveAttribute("data-effect-on", "");
  await expect(toggle(page, "Ripple on")).toBeChecked();
}

/** Slows the ink down so a test can look at it part way. */
const slowInk = (page: Page) => page.addStyleTag({ content: ":root{--ripple-duration:5s}" });

/** Presses the button at a share of its width and height, and returns where, in px from its corner. */
async function pressAt(page: Page, target: Locator, x: number, y: number) {
  const box = await target.boundingBox();
  if (!box) throw new Error("the button isn't on the page");
  await page.mouse.move(box.x + box.width * x, box.y + box.height * y);
  await page.mouse.down();
  await page.mouse.up();
  return { x: box.width * x, y: box.height * y, box };
}

/** The centre of the ink, in px from the button's top left corner. */
const inkCentre = (target: Locator) =>
  target.evaluate((node) => {
    const ink = node.querySelector('[data-slot="ripple-ink"]');
    if (!ink) return null;
    const own = node.getBoundingClientRect();
    // The ink grows from its centre, so its box's centre is the press point at every frame.
    const box = ink.getBoundingClientRect();
    return { x: box.left + box.width / 2 - own.left, y: box.top + box.height / 2 - own.top };
  });

test.describe("US-MOT-17 Component effects: ripple's page", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the page has the playground, the ThemeProvider code and its sections, and no props table", async ({
    page,
  }) => {
    await openRipple(page);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ripple");
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText(
      "Component effects",
    );
    await expect(page.getByTestId("effect-tags").getByRole("listitem")).toHaveText([
      "Component effect",
      "All browsers",
    ]);
    await expect(page.locator("main h2")).toHaveText([
      "Playground",
      "Customise",
      "Installation",
      "How it works",
      "Reduced motion",
      "Browsers",
      "Write your own",
      "Accessibility",
    ]);
    await expect(page.locator("main table")).toHaveCount(0);
    await expect(page.locator("#props")).toHaveCount(0);

    await expectCode(
      page,
      'import { ripple } from "@/lib/effects/ripple"',
      "<ThemeProvider effects={[ripple]}>",
    );
    await expect(page.locator("[data-install]")).toContainText("npx kolamui add ripple");
    await expect(page.getByTestId("install-note")).toHaveText(
      "Writes lib/effects/ripple.ts and lib/effects/ripple.css, then prints the line to add: Pass ripple to ThemeProvider: <ThemeProvider effects={[ripple]}>.",
    );
    await expect(page.locator("[data-write-your-own]")).toContainText("defineEffect({");
    await expect(page.locator("main")).toContainText("kolam check warns");
    await expect(playground(page)).toContainText("Press any button");
  });

  test("the playground has solid, outline, ghost and accent buttons, a disabled and a busy one", async ({
    page,
  }) => {
    await openRipple(page);
    for (const name of ["Save changes", "Cancel", "More options", "Publish"]) {
      await expect(button(page, name)).toBeEnabled();
      await expect(button(page, name)).toHaveAttribute("data-slot", "button");
    }
    await expect(button(page, "Delete")).toBeDisabled();
    await expect(button(page, /Saving/)).toHaveAttribute("aria-busy", "true");
    await expect(stage(page)).toContainText("Disabled and busy buttons never ripple.");
  });

  test("the effect menu lists Ripple under Component effects, with glass refraction and specular", async ({
    page,
  }) => {
    await openRipple(page);
    const nav = page.getByRole("navigation", { name: "Interactions" });
    await expect(nav.getByRole("link", { name: "Ripple" })).toHaveAttribute("aria-current", "page");
    await expect(
      nav.getByRole("link", { name: /^(Ripple|Glass refraction|Specular)$/ }),
    ).toHaveText(["Ripple", "Glass refraction", "Specular"]);
    await expect(nav.locator("[data-soon]")).toHaveCount(0);
  });

  test("a press spreads ink in the text colour at 18% from the press point, clipped to the button", async ({
    page,
  }) => {
    await openRipple(page);
    await slowInk(page);
    const save = button(page, "Save changes");
    const before = await save.boundingBox();
    const press = await pressAt(page, save, 0.25, 0.7);
    const ink = save.locator('[data-slot="ripple-ink"]');
    await expect(ink).toHaveCount(1);
    await expect(ink).toHaveAttribute("aria-hidden", "true");
    await expect(save).toHaveAttribute("data-ripple", "");

    const centre = await inkCentre(save);
    expect(centre?.x).toBeCloseTo(press.x, 0);
    expect(centre?.y).toBeCloseTo(press.y, 0);

    const look = await ink.evaluate((node) => {
      const style = getComputedStyle(node);
      const parent = getComputedStyle(node.parentElement as Element);
      return {
        background: style.backgroundColor,
        text: parent.color,
        pointerEvents: style.pointerEvents,
        position: style.position,
        contain: parent.contain,
        overflow: parent.overflow,
      };
    });
    expect(look.pointerEvents).toBe("none");
    expect(look.position).toBe("absolute");
    // The button clips its ink without its overflow being touched.
    expect(look.contain).toBe("paint");
    expect(look.overflow).toBe("visible");
    // 18% of the button's own text colour.
    expect(look.background).toMatch(/0\.18\)$/);
    expect(look.background).toMatch(/^color\(srgb|^rgba\(/);

    // Nothing about the button itself changes: its size, and its name.
    expect(await save.boundingBox()).toEqual(before);
    await expect(save).toHaveAccessibleName("Save changes");
  });

  test("the ink takes 520 ms, then it and the clipping are gone", async ({ page }) => {
    await openRipple(page);
    const cancel = button(page, "Cancel");
    const duration = page.evaluate(
      () =>
        new Promise<string>((resolve) => {
          new MutationObserver((records, observer) => {
            for (const record of records) {
              for (const node of record.addedNodes) {
                if (node instanceof HTMLElement && node.dataset.slot === "ripple-ink") {
                  observer.disconnect();
                  resolve(getComputedStyle(node).animationDuration);
                }
              }
            }
          }).observe(document.body, { childList: true, subtree: true });
        }),
    );
    await pressAt(page, cancel, 0.5, 0.5);
    expect(await duration).toBe("0.52s");
    await expect(inks(page)).toHaveCount(0);
    await expect(cancel).not.toHaveAttribute("data-ripple");
    expect(
      await cancel.evaluate((node) => {
        const style = getComputedStyle(node);
        return [style.overflow, style.contain, node.style.overflow];
      }),
    ).toEqual(["visible", "none", ""]);
  });

  test("Enter and Space spread from the centre", async ({ page }) => {
    await openRipple(page);
    await slowInk(page);
    for (const [name, key] of [
      ["More options", "Enter"],
      ["Publish", "Space"],
    ] as const) {
      const target = button(page, name);
      await target.focus();
      await page.keyboard.press(key);
      await expect(target.locator('[data-slot="ripple-ink"]')).toHaveCount(1);
      const box = await target.boundingBox();
      const centre = await inkCentre(target);
      expect(centre?.x).toBeCloseTo((box?.width ?? 0) / 2, 0);
      expect(centre?.y).toBeCloseTo((box?.height ?? 0) / 2, 0);
    }
  });

  test("the focus ring still shows around a rippling button", async ({ page }) => {
    await openRipple(page);
    await slowInk(page);
    const save = button(page, "Save changes");
    await save.focus();
    const ring = () => save.evaluate((node) => getComputedStyle(node).boxShadow);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    const before = await ring();
    await page.keyboard.press("Enter");
    await expect(save.locator('[data-slot="ripple-ink"]')).toHaveCount(1);
    expect(await ring()).toBe(before);
    expect(
      await save.evaluate((node) => {
        const style = getComputedStyle(node);
        return `${style.outlineStyle} ${style.outlineWidth} ${style.boxShadow}`;
      }),
    ).not.toBe("none 0px none");
  });

  test("a disabled button and a busy button show no ink", async ({ page }) => {
    await openRipple(page);
    await slowInk(page);
    await pressAt(page, button(page, "Delete"), 0.5, 0.5);
    await pressAt(page, button(page, /Saving/), 0.5, 0.5);
    await button(page, /Saving/).focus();
    await page.keyboard.press("Enter");
    await expect(inks(page)).toHaveCount(0);
    // The effect is running: the button next to them ripples.
    await pressAt(page, button(page, "Save changes"), 0.5, 0.5);
    await expect(inks(page)).toHaveCount(1);
  });

  test("with the Reduced motion switch on no ink plays, and the pressed look still shows", async ({
    page,
  }) => {
    await openRipple(page);
    await slowInk(page);
    await toggleReducedMotion(page);
    await expect(stage(page)).toHaveAttribute("data-reduced", "");
    const cancel = button(page, "Cancel");
    const resting = await cancel.evaluate((node) => getComputedStyle(node).backgroundColor);
    const box = await cancel.boundingBox();
    if (!box) throw new Error("no Cancel button");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect(inks(page)).toHaveCount(0);
    // The button's own pressed fill.
    await expect
      .poll(() => cancel.evaluate((node) => getComputedStyle(node).backgroundColor))
      .not.toBe(resting);
    await page.mouse.up();
    await cancel.focus();
    await page.keyboard.press("Enter");
    await expect(inks(page)).toHaveCount(0);

    await toggleReducedMotion(page);
    await pressAt(page, cancel, 0.5, 0.5);
    await expect(inks(page)).toHaveCount(1);
  });

  test("with the system's reduced motion no ink plays", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openRipple(page);
    await pressAt(page, button(page, "Save changes"), 0.5, 0.5);
    await button(page, "Publish").focus();
    await page.keyboard.press("Enter");
    await expect(inks(page)).toHaveCount(0);
  });

  test("Ripple on installs the effect and cleans it up, ink included", async ({ page }) => {
    await openRipple(page);
    await slowInk(page);
    const save = button(page, "Save changes");
    await pressAt(page, save, 0.5, 0.5);
    await expect(inks(page)).toHaveCount(1);

    await toggle(page, "Ripple on").click();
    await expect(toggle(page, "Ripple on")).not.toBeChecked();
    // Switching it off removes the ink that was playing and stops the clipping.
    await expect(inks(page)).toHaveCount(0);
    await expect(save).not.toHaveAttribute("data-ripple");
    await pressAt(page, save, 0.5, 0.5);
    await save.focus();
    await page.keyboard.press("Enter");
    await expect(inks(page)).toHaveCount(0);

    await toggle(page, "Ripple on").click();
    await pressAt(page, save, 0.5, 0.5);
    await expect(inks(page)).toHaveCount(1);
  });

  test("Light and Dark change only the stage, and ink follows each button's text colour", async ({
    page,
  }) => {
    await openRipple(page);
    await slowInk(page);
    await pickStyle(page, "Dark");
    await expect(stage(page)).toHaveAttribute("data-mode", "dark");
    await expect(page.locator("html")).not.toHaveAttribute("data-mode", "dark");
    for (const name of ["Save changes", "Cancel"]) {
      const target = button(page, name);
      await pressAt(page, target, 0.5, 0.5);
      const colours = await target.evaluate((node) => {
        const ink = node.querySelector('[data-slot="ripple-ink"]');
        const probe = document.createElement("span");
        probe.style.color = `color-mix(in srgb, ${getComputedStyle(node).color} 18%, transparent)`;
        node.append(probe);
        const expected = getComputedStyle(probe).color;
        probe.remove();
        return { ink: ink ? getComputedStyle(ink).backgroundColor : null, expected };
      });
      // The same colour, to the browser's rounding of each channel.
      const channels = (colour: string | null) => (colour?.match(/[\d.]+/g) ?? []).map(Number);
      expect(channels(colours.ink), name).toHaveLength(channels(colours.expected).length);
      channels(colours.expected).forEach((channel, index) => {
        expect(channels(colours.ink)[index], name).toBeCloseTo(channel, 2);
      });
    }
  });

  test("the page is in search and has a Markdown form", async ({ page }) => {
    const markdown = await page.request.get("/interactions/ripple.md");
    expect(markdown.status()).toBe(200);
    const text = await markdown.text();
    expect(text).toContain("# Ripple");
    expect(text).toContain("npx kolamui add ripple");
    expect(text).toContain("## Write your own");
    expect(await (await page.request.get("/llms.txt")).text()).toContain("/interactions/ripple");
  });
});

test.describe("US-MOT-17 Component effects: the gallery's section", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  const section = (page: Page) => page.getByTestId("component-effects");
  const cards = (page: Page) => section(page).getByTestId("component-effect-card");
  const rippleCard = (page: Page) => section(page).locator('[data-effect="ripple"]');

  async function openGallery(page: Page) {
    await page.goto("/interactions");
    await expect(section(page)).toBeVisible();
    await page.waitForLoadState("networkidle");
  }

  test("lists ripple, glass refraction and specular apart from the other effects, each with its reduced-motion form and browsers", async ({
    page,
  }) => {
    await openGallery(page);
    await expect(section(page).getByRole("heading", { level: 2 })).toHaveText("Component effects");
    await expect(page.getByTestId("component-effect-count")).toHaveText("8 effects");
    await expect(cards(page)).toHaveCount(8);
    expect(
      await cards(page).evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("data-effect")),
      ),
    ).toEqual([
      "ripple",
      "glass-refraction",
      "specular",
      "magnetic",
      "shine",
      "focus-glow",
      "click-burst",
      "edge-blur",
    ]);
    const first = cards(page).and(
      page.locator(
        '[data-effect="ripple"], [data-effect="glass-refraction"], [data-effect="specular"]',
      ),
    );
    await expect(first.locator('[data-slot="effect-reduced-motion"]')).toHaveText([
      "Reduced motion: no ink; the pressed look stays.",
      "Reduced motion: unchanged; refraction doesn't move.",
      "Reduced motion: the light rests at the top-left edge.",
    ]);
    await expect(first.locator('[data-slot="effect-browsers"]')).toHaveText([
      "Every modern browser.",
      "Chromium; other browsers keep frosted glass.",
      "Every modern browser.",
    ]);
    // The other interactions keep their own grid; no component effect is among them.
    const others = page.getByTestId("effect-card");
    await expect(page.getByTestId("effect-count")).toHaveText(
      `${(await others.count()) + (await cards(page).count())} interactions`,
    );
    await expect(page.locator('[data-testid="effect-card"][data-effect="ripple"]')).toHaveCount(0);
  });

  test("every card links its page with nothing marked Soon; ripple opens its page", async ({
    page,
  }) => {
    await openGallery(page);
    await expect(section(page).getByRole("link")).toHaveCount(8);
    await expect(section(page).locator('[data-slot="soon"], [data-soon]')).toHaveCount(0);
    const link = rippleCard(page).getByRole("link", { name: "Ripple" });
    await expect(link).toHaveAttribute("href", "/interactions/ripple");
    await link.click();
    await expect(page).toHaveURL(/\/interactions\/ripple$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ripple");
  });

  test("ripple's card is a still Save changes button until it is hovered, then plays a press with ink and takes real ones", async ({
    page,
  }) => {
    await openGallery(page);
    await page.addStyleTag({ content: ":root{--ripple-duration:5s}" });
    const card = rippleCard(page);
    await card.scrollIntoViewIfNeeded();
    const picture = card.locator('[data-slot="effect-preview"]');
    const button = picture.getByRole("button", { name: "Save changes" });
    await expect(button).toBeVisible();
    // At rest: nothing moves, and there is no ink.
    await expect(card).not.toHaveAttribute("data-playing");
    await page.waitForTimeout(600);
    await expect(inks(page)).toHaveCount(0);
    expect(await picture.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);

    await card.hover();
    await expect(card).toHaveAttribute("data-playing", "");
    await expect(picture.locator('[data-slot="ripple-ink"]')).toHaveCount(1);
    // The button is live: a real press adds ink of its own.
    await button.click();
    await expect(picture.locator('[data-slot="ripple-ink"]')).toHaveCount(2);

    await button.blur();
    await page.mouse.move(5, 5);
    await expect(card).not.toHaveAttribute("data-playing");
    await expect(inks(page)).toHaveCount(0);
  });

  test("ripple's card plays while it has keyboard focus", async ({ page }) => {
    await openGallery(page);
    await page.addStyleTag({ content: ":root{--ripple-duration:5s}" });
    const card = rippleCard(page);
    const button = card.getByRole("button", { name: "Save changes" });
    await button.focus();
    await expect(card).toHaveAttribute("data-playing", "");
    await expect(card.locator('[data-slot="ripple-ink"]')).toHaveCount(1);
    await page.keyboard.press("Enter");
    await expect(card.locator('[data-slot="ripple-ink"]')).toHaveCount(2);
    // Moving on to the card's own link keeps it playing; leaving the card stops it.
    await page.keyboard.press("Tab");
    await expect(card.getByRole("link")).toBeFocused();
    await expect(card).toHaveAttribute("data-playing", "");
    await card.getByRole("link").blur();
    await expect(card).not.toHaveAttribute("data-playing");
    await expect(inks(page)).toHaveCount(0);
  });

  test("with reduced motion ripple's card stays still when hovered and focused", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openGallery(page);
    const card = rippleCard(page);
    await card.hover();
    await card.getByRole("button", { name: "Save changes" }).click();
    await page.waitForTimeout(400);
    await expect(card).not.toHaveAttribute("data-playing");
    await expect(inks(page)).toHaveCount(0);
  });

  test("nothing plays while the section is off screen", async ({ page }) => {
    await openGallery(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    await expect(rippleCard(page)).not.toHaveAttribute("data-playing");
    await expect(inks(page)).toHaveCount(0);
  });
});

test.describe("US-MOT-17 Component effects: on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("ripple's card plays once when half of it has scrolled into view, then is still again", async ({
    page,
  }) => {
    await page.goto("/interactions");
    const card = page.locator('[data-testid="component-effect-card"][data-effect="ripple"]');
    await expect(card).not.toHaveAttribute("data-playing");
    await card.locator('[data-slot="effect-preview"]').scrollIntoViewIfNeeded();
    await expect(card).toHaveAttribute("data-playing", "");
    await expect(card).not.toHaveAttribute("data-playing", "", { timeout: 5000 });
    await expect(inks(page)).toHaveCount(0);
  });

  test("the phone menu lists Ripple, Glass refraction and Specular", async ({ page }) => {
    await page.goto("/interactions/ripple");
    await page.getByRole("button", { name: "Docs menu" }).click();
    const nav = page.getByRole("dialog").getByRole("navigation", { name: "Interactions" });
    for (const name of ["Ripple", "Glass refraction", "Specular"]) {
      await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
    }
    await expect(nav.locator("[data-soon]")).toHaveCount(0);
  });
});
