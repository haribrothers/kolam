import { effectHref, galleryEffects } from "../src/lib/effects-gallery";
import { expect, type Locator, type Page, test } from "./support/test";

async function open(page: Page, name: string) {
  await page.goto(`/preview/${name}`);
  await expect(page.locator("main[data-ready]")).toBeVisible();
}

/** The play state of each animation running under the locator, by animation name. */
function animations(locator: Locator) {
  return locator.evaluate((element) =>
    element
      .getAnimations({ subtree: true })
      .map((animation) => `${(animation as CSSAnimation).animationName}:${animation.playState}`),
  );
}

/** Pushes the demo below the fold, so its effect is off screen. */
const pushOffScreen = (page: Page) =>
  page.evaluate(() => {
    document.querySelector("main")?.style.setProperty("padding-top", "300vh");
  });

/** Makes the tab look hidden to the page, as switching away from it would. */
const hideTab = (page: Page) =>
  page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });

test.describe("US-MOT-09", () => {
  test("pulli-field ripples its dots in waves, accent at the crest, and stops off screen", async ({
    page,
  }) => {
    await open(page, "pulli-field");
    const field = page.locator("[data-slot=pulli-field]");
    await expect
      .poll(async () => new Set(await animations(field)))
      .toEqual(new Set(["kolam-pulli:running"]));
    const colours = await field.evaluate((element) => {
      const dot = element.querySelector("span") as HTMLElement;
      const effect = dot.getAnimations()[0]?.effect as KeyframeEffect | undefined;
      const keyframes = effect?.getKeyframes().map((frame) => frame.backgroundColor);
      const probe = (name: string) => {
        const i = document.createElement("i");
        i.style.color = `var(${name})`;
        document.body.append(i);
        const color = getComputedStyle(i).color;
        i.remove();
        return color;
      };
      return { keyframes, accent: probe("--accent"), faint: probe("--faint-foreground") };
    });
    expect(colours.keyframes).toContain(colours.accent);
    expect(colours.keyframes).toContain(colours.faint);
    await pushOffScreen(page);
    await expect
      .poll(async () => new Set(await animations(field)))
      .toEqual(new Set(["kolam-pulli:paused"]));
  });

  test("marquee pauses under the pointer and with focus inside; its loop copy is hidden from screen readers", async ({
    page,
  }) => {
    await open(page, "marquee");
    const marquee = page.getByRole("group", { name: "Customers" });
    await expect
      .poll(() => animations(marquee))
      .toEqual(["kolam-marquee:running", "kolam-marquee:running"]);
    await marquee.hover();
    await expect
      .poll(() => animations(marquee))
      .toEqual(["kolam-marquee:paused", "kolam-marquee:paused"]);
    await page.mouse.move(0, 0);
    await expect
      .poll(() => animations(marquee))
      .toEqual(["kolam-marquee:running", "kolam-marquee:running"]);
    await page.keyboard.press("Tab");
    await expect(marquee).toBeFocused();
    await expect
      .poll(() => animations(marquee))
      .toEqual(["kolam-marquee:paused", "kolam-marquee:paused"]);
    // Each name is read once: the copy that closes the loop is out of the accessibility tree.
    const snapshot = await marquee.ariaSnapshot();
    expect(snapshot.match(/Acme/g)).toHaveLength(1);
  });

  test("marquee stops in a hidden tab", async ({ page }) => {
    await open(page, "marquee");
    const marquee = page.getByRole("group", { name: "Customers" });
    await expect.poll(() => animations(marquee)).toContain("kolam-marquee:running");
    await hideTab(page);
    await expect
      .poll(() => animations(marquee))
      .toEqual(["kolam-marquee:paused", "kolam-marquee:paused"]);
  });

  test("glow-card's glow follows the pointer, and stays centred on touch", async ({ page }) => {
    await open(page, "glow-card");
    const card = page.locator("[data-slot=glow-card]");
    const box = await card.boundingBox();
    if (!box) throw new Error("no card");
    await page.mouse.move(box.x + 40, box.y + 30);
    await expect
      .poll(() =>
        card.evaluate((el) => [
          el.style.getPropertyValue("--k-x"),
          el.style.getPropertyValue("--k-y"),
        ]),
      )
      .toEqual(["40px", "30px"]);
    const glow = () => card.evaluate((el) => getComputedStyle(el, "::before").opacity);
    await expect.poll(glow).toBe("1");
    // A touch on the card leaves the glow in the middle.
    await card.dispatchEvent("pointermove", {
      pointerType: "touch",
      clientX: box.x + 5,
      clientY: box.y + 5,
    });
    expect(await card.evaluate((el) => el.style.getPropertyValue("--k-x"))).toBe("");
    // Keyboard focus inside shows the glow, centred.
    await page.mouse.move(0, 0);
    await page.getByRole("link", { name: "Browse themes" }).focus();
    await expect.poll(glow).toBe("1");
  });

  test('text-shimmer sweeps a sheen across "Ship faster" in two readable colours', async ({
    page,
  }) => {
    await open(page, "text-shimmer");
    const headline = page.getByRole("heading", { name: "Ship faster" });
    await expect.poll(() => animations(headline)).toEqual(["kolam-text-shimmer:running"]);
    const { image, foreground, muted } = await headline.evaluate((element) => {
      const probe = (name: string) => {
        const i = document.createElement("i");
        i.style.color = `var(${name})`;
        document.body.append(i);
        const color = getComputedStyle(i).color;
        i.remove();
        return color;
      };
      return {
        image: getComputedStyle(element).backgroundImage,
        foreground: probe("--foreground"),
        muted: probe("--muted-foreground"),
      };
    });
    // Only foreground and muted-foreground paint the text; both keep 4.5:1 on the page.
    const colours = new Set(image.match(/(?:rgb|oklch|color|lab)\([^)]*\)/g));
    expect([...colours].sort()).toEqual([foreground, muted].sort());
  });

  test("number-roll rolls to the new value in 600 ms and says only the final number", async ({
    page,
  }) => {
    await open(page, "number-roll");
    const roll = page.getByTestId("installs");
    const shown = roll.locator("[aria-hidden=true]");
    const live = roll.locator("[aria-live=polite]");
    await expect(shown).toHaveText("1,284");
    await expect(roll).toHaveCSS("font-variant-numeric", "tabular-nums");
    const seen = new Set<string>();
    await page.getByRole("button", { name: "Add 12 installs" }).click();
    await expect(live).toHaveText("1,296");
    const started = Date.now();
    while (Date.now() - started < 400) {
      seen.add((await shown.textContent()) ?? "");
      await expect(live).toHaveText("1,296");
    }
    await expect(shown).toHaveText("1,296");
    // Digits between the two values went past on screen.
    expect([...seen].some((text) => text !== "1,284" && text !== "1,296")).toBe(true);
    expect(await roll.ariaSnapshot()).toBe("- text: 1,296");
  });

  test("typewriter types one character at a time with a caret; the full text is its name from the start", async ({
    page,
  }) => {
    await page.goto("/preview/typewriter");
    const heading = page.getByRole("heading", { name: "Build it once. Theme it forever." });
    await expect(heading).toBeVisible();
    const typed = heading.locator("[aria-hidden=true]");
    await expect.poll(async () => (await typed.textContent())?.length).toBeGreaterThan(0);
    const partway = (await typed.textContent()) ?? "";
    expect("Build it once. Theme it forever.".startsWith(partway)).toBe(true);
    await expect(typed).toHaveText("Build it once. Theme it forever.", { timeout: 8000 });
    await expect.poll(() => animations(heading)).toEqual(["kolam-caret:running"]);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("every effect shows a still frame, and the typewriter its full text", async ({ page }) => {
      for (const name of ["pulli-field", "marquee", "text-shimmer", "typewriter"]) {
        await open(page, name);
        await page.waitForTimeout(200);
        const running = await page.evaluate(
          () =>
            document.getAnimations().filter((animation) => animation.playState === "running")
              .length,
        );
        expect(running, name).toBe(0);
      }
      await expect(
        page
          .getByRole("heading", { name: "Build it once. Theme it forever." })
          .locator("[aria-hidden=true]"),
      ).toHaveText("Build it once. Theme it forever.");

      await open(page, "number-roll");
      await page.getByRole("button", { name: "Add 12 installs" }).click();
      await expect(page.getByTestId("installs").locator("[aria-hidden=true]")).toHaveText("1,296", {
        timeout: 50,
      });
    });
  });

  test.describe("the props their playgrounds tune", () => {
    /** Opens an effect's page with some props set through its query string. */
    async function tuned(page: Page, name: string, query: string) {
      const effect = galleryEffects.find((entry) => entry.name === name);
      if (!effect) throw new Error(`${name} has no page`);
      await page.goto(`${effectHref(effect)}${query}`);
      await expect(page.locator("[data-testid=effect-playground][data-ready]")).toBeVisible();
      return page.getByTestId("playground-stage").locator(`[data-slot=${name}]`);
    }
    /** How long one run of the first animation under the locator takes, in ms. */
    const duration = (locator: Locator) =>
      locator.evaluate((element) =>
        Number(element.getAnimations({ subtree: true })[0]?.effect?.getComputedTiming().duration),
      );
    /** The colour a token resolves to under the locator. */
    const token = (locator: Locator, name: string) =>
      locator.evaluate((element, name) => {
        const i = document.createElement("i");
        i.style.color = `var(${name})`;
        element.append(i);
        const color = getComputedStyle(i).color;
        i.remove();
        return color;
      }, name);

    test("pulli-field: waveSpeed slows the waves and crest colours their crest", async ({
      page,
    }) => {
      const normal = await tuned(page, "pulli-field", "");
      await expect.poll(() => duration(normal)).toBeGreaterThan(0);
      const base = await duration(normal);
      const slow = await tuned(page, "pulli-field", "?waveSpeed=slow&crest=chart-2");
      await expect.poll(() => duration(slow)).toBeCloseTo(base * 1.5, 0);
      const crest = await token(slow, "--chart-2");
      const keyframes = await slow.evaluate((element) => {
        const effect = element.querySelector("span")?.getAnimations()[0]?.effect as
          | KeyframeEffect
          | undefined;
        return effect?.getKeyframes().map((frame) => frame.backgroundColor) ?? [];
      });
      expect(keyframes).toContain(crest);
    });

    test("marquee: gap spaces the items and the fade edges mask both ends", async ({ page }) => {
      const gap = (locator: Locator) =>
        locator
          .locator("> div > div")
          .first()
          .evaluate((track) => getComputedStyle(track).columnGap);
      const medium = await gap(await tuned(page, "marquee", ""));
      const wide = await tuned(page, "marquee", "?gap=lg&edges=fade");
      expect(Number.parseFloat(await gap(wide))).toBeGreaterThan(Number.parseFloat(medium));
      expect(
        await wide
          .locator("> div")
          .first()
          .evaluate((element) => getComputedStyle(element).maskImage),
      ).toContain("linear-gradient");
    });

    test("text-shimmer: speed shortens the sweep", async ({ page }) => {
      const normal = await tuned(page, "text-shimmer", "");
      await expect.poll(() => duration(normal)).toBeGreaterThan(0);
      const base = await duration(normal);
      const fast = await tuned(page, "text-shimmer", "?speed=fast");
      await expect.poll(() => duration(fast)).toBeCloseTo(base * 0.5, 0);
    });

    test('number-roll: format "compact" shortens the number', async ({ page }) => {
      const roll = await tuned(page, "number-roll", "?value=9500&format=compact");
      // It counts once it is seen.
      await roll.scrollIntoViewIfNeeded();
      await expect(roll.locator("[aria-hidden=true]")).toHaveText("9.5K");
    });

    test("typewriter: caret off leaves the caret out", async ({ page }) => {
      const typed = await tuned(page, "typewriter", "?caret=false");
      await expect(typed).toContainText("Build it once. Theme it forever.");
      await expect.poll(() => animations(typed)).toEqual([]);
      await expect(typed.locator("[aria-hidden=true] > span")).toHaveCount(0);
    });
  });

  test("an effect off screen doesn't start", async ({ page }) => {
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        document.querySelector("main")?.style.setProperty("padding-top", "300vh");
      });
    });
    await open(page, "typewriter");
    await page.waitForTimeout(600);
    const typed = page.locator("[data-slot=typewriter] [aria-hidden=true]");
    await expect(typed).toHaveText("");
  });
});
