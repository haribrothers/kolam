import { expect, type Page, test } from "@playwright/test";

// Motion moments are tokens a project sets in its own CSS: how a dialog enters, how far a button
// sinks when pressed, how a switch thumb stretches. The defaults keep today's motion; a value set
// on :root changes every instance, and one set on an element changes only that one. With reduced
// motion nothing moves or scales.

const moments = {
  "--dialog-enter-scale": "0.98",
  "--dialog-enter-y": "0px",
  "--overlay-enter-scale": "0.94",
  "--overlay-enter-y": "4px",
  "--sheet-enter-distance": "100%",
  "--toast-enter-y": "8px",
  "--press-scale": "1",
  "--indicator-duration": "var(--duration-base)",
  "--indicator-ease": "var(--ease-standard)",
  "--expand-duration": "var(--duration-base)",
  "--check-draw-duration": "var(--duration-fast)",
  "--switch-thumb-stretch": "1",
  "--otp-enter-scale": "1",
};

async function preview(page: Page, item: string, css?: string) {
  await page.goto(`/preview/${item}?primitives=base-ui`);
  await expect(page.locator("main[data-ready]")).toBeVisible();
  if (css) await page.addStyleTag({ content: css });
}

/** Opens the demo's dialog and records the panel's scale and vertical offset each frame. */
async function openDialog(page: Page) {
  const trigger = page.getByRole("button", { name: "Rename project" });
  return trigger.evaluate(async (button) => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    (button as HTMLElement).click();
    const frames: { scale: string; y: number; opacity: number }[] = [];
    for (let i = 0; i < 40; i++) {
      await frame();
      const panel = document.querySelector<HTMLElement>("[data-slot=dialog-content]");
      if (!panel) continue;
      const style = getComputedStyle(panel);
      frames.push({
        scale: style.scale,
        y: new DOMMatrix(style.transform === "none" ? undefined : style.transform).m42,
        opacity: Number(style.opacity),
      });
    }
    const animated = document
      .getAnimations()
      .filter(
        (animation) =>
          (animation.effect as KeyframeEffect | null)?.target ===
          document.querySelector("[data-slot=dialog-content]"),
      )
      .map((animation) => String((animation as CSSTransition).transitionProperty));
    return { frames, animated };
  });
}

const scaleOf = (value: string) => (value === "none" ? 1 : Number(value.split(" ")[0]));

test.describe("US-MOT-16 motion moment tokens", () => {
  test("every moment token is on :root with its default", async ({ page }) => {
    await preview(page, "button");
    // A default that names another token resolves to that token's value.
    const values = await page.evaluate((entries) => {
      const style = getComputedStyle(document.documentElement);
      const read = (name: string) => style.getPropertyValue(name).trim();
      return entries.map(([name, value]) => {
        const named = /^var\((--[a-z-]+)\)$/.exec(value)?.[1];
        return [read(name), named ? read(named) : value];
      });
    }, Object.entries(moments));
    for (const [actual = "", expected = ""] of values) {
      if (/^[\d.]+$/.test(expected)) {
        expect(Number.parseFloat(actual)).toBe(Number.parseFloat(expected));
      } else {
        expect(actual).toBe(expected);
      }
    }
  });

  test("by default a dialog scales up from 98% and doesn't rise", async ({ page }) => {
    await preview(page, "dialog");
    const { frames } = await openDialog(page);
    const first = frames[0];
    expect(scaleOf(first?.scale ?? "1")).toBeLessThan(1);
    expect(scaleOf(first?.scale ?? "1")).toBeGreaterThanOrEqual(0.98);
    for (const frame of frames) expect(Math.abs(frame.y)).toBeLessThan(0.5);
    expect(scaleOf(frames.at(-1)?.scale ?? "0")).toBe(1);
  });

  test("--dialog-enter-scale: 1 and --dialog-enter-y: 24px make the dialog rise with no scale", async ({
    page,
  }) => {
    await preview(page, "dialog", ":root { --dialog-enter-scale: 1; --dialog-enter-y: 24px; }");
    const { frames } = await openDialog(page);
    for (const frame of frames) expect(scaleOf(frame.scale)).toBe(1);
    const first = frames[0]?.y ?? 0;
    expect(first).toBeGreaterThan(8);
    expect(first).toBeLessThanOrEqual(24);
    // It rises: the offset only shrinks, to nothing.
    let previous = first;
    for (const frame of frames.slice(1)) {
      expect(frame.y).toBeLessThanOrEqual(previous + 0.01);
      previous = frame.y;
    }
    expect(Math.abs(frames.at(-1)?.y ?? 1)).toBeLessThan(0.5);
  });

  test("with reduced motion the dialog only fades, whatever the moment tokens say", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await preview(page, "dialog", ":root { --dialog-enter-scale: 0.8; --dialog-enter-y: 24px; }");
    const { frames } = await openDialog(page);
    for (const frame of frames) {
      expect(scaleOf(frame.scale)).toBe(1);
      expect(Math.abs(frame.y)).toBeLessThan(0.5);
    }
    expect(frames[0]?.opacity ?? 1).toBeLessThan(1);
    expect(frames.at(-1)?.opacity).toBe(1);
  });

  test("--press-scale: 0.97 shrinks a pressed button; the default doesn't", async ({ page }) => {
    await preview(page, "button");
    const button = page.getByRole("button", { name: "Default", exact: true });
    const pressed = async () => {
      await button.hover();
      await page.mouse.down();
      await page.waitForTimeout(250);
      const scale = await button.evaluate((el) => getComputedStyle(el).scale);
      await page.mouse.up();
      return scaleOf(scale);
    };
    expect(await pressed()).toBe(1);
    await page.addStyleTag({ content: ":root { --press-scale: 0.97; }" });
    expect(await pressed()).toBeCloseTo(0.97, 3);
    // It springs back on release.
    await expect
      .poll(() => button.evaluate((el) => getComputedStyle(el).scale))
      .toMatch(/^(none|1)$/);
  });

  test("a moment token set on one element changes only that one", async ({ page }) => {
    await preview(page, "button");
    const one = page.getByRole("button", { name: "Default", exact: true });
    const other = page.getByRole("button", { name: "Secondary", exact: true });
    await one.evaluate((el) => el.style.setProperty("--press-scale", "0.9"));
    for (const [button, expected] of [
      [one, 0.9],
      [other, 1],
    ] as const) {
      await button.hover();
      await page.mouse.down();
      await page.waitForTimeout(250);
      const scale = await button.evaluate((el) => getComputedStyle(el).scale);
      await page.mouse.up();
      expect(scaleOf(scale)).toBeCloseTo(expected, 3);
    }
  });

  test("with reduced motion a pressed button doesn't scale", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await preview(page, "button", ":root { --press-scale: 0.9; }");
    const button = page.getByRole("button", { name: "Default", exact: true });
    await button.hover();
    await page.mouse.down();
    await page.waitForTimeout(250);
    expect(scaleOf(await button.evaluate((el) => getComputedStyle(el).scale))).toBe(1);
    await page.mouse.up();
  });

  /** Ticks the box and returns the tick's stroke transitions: their duration, and the first offset. */
  async function tick(page: Page) {
    const box = page.getByRole("checkbox", { name: /Share usage data/ });
    await box.click();
    return box.evaluate(async (root) => {
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      const host = root.closest("label") ?? root.parentElement ?? root;
      const path = host.querySelector("svg path") as SVGPathElement | null;
      if (!path) return { durations: [], offset: -1 };
      const offset = Number.parseFloat(getComputedStyle(path).strokeDashoffset);
      await frame();
      const durations = path
        .getAnimations()
        .map((animation) => Number(animation.effect?.getComputedTiming().duration));
      return { durations, offset };
    });
  }

  test("the checkbox tick draws over --check-draw-duration; 0ms shows it at once", async ({
    page,
  }) => {
    await preview(page, "checkbox");
    const drawn = await tick(page);
    expect(drawn.durations).toContain(120);
    await preview(page, "checkbox", ":root { --check-draw-duration: 0ms; }");
    const instant = await tick(page);
    expect(instant.durations).toEqual([]);
    expect(instant.offset).toBe(0);
  });

  test("--switch-thumb-stretch: 1.2 widens the thumb while pressed, then it settles", async ({
    page,
  }) => {
    await preview(page, "switch", ":root { --switch-thumb-stretch: 1.2; }");
    const control = page.getByRole("switch", { name: "Wi-Fi" });
    const thumbScale = () =>
      control.evaluate((el) => {
        const root = el.closest("[data-slot=switch]") ?? el;
        const thumb = root.querySelector("span:not([data-slot])") as HTMLElement;
        return getComputedStyle(thumb).scale;
      });
    await control.hover();
    await page.mouse.down();
    await expect.poll(thumbScale).toBe("1.2 1");
    await page.mouse.up();
    await expect.poll(thumbScale).toMatch(/^(none|1)$/);
  });

  test("--otp-enter-scale: 0.8 grows each new character; the default doesn't", async ({ page }) => {
    const typeOne = async () => {
      const field = page.getByRole("textbox").first();
      await field.focus();
      await page.keyboard.type("4");
      return page.evaluate(() =>
        document
          .getAnimations()
          .map((animation) => {
            const effect = animation.effect as KeyframeEffect | null;
            const target = effect?.target as Element | null;
            const sizes = effect?.getKeyframes().map((key) => key.fontSize) ?? [];
            return target?.getAttribute("data-slot") === "input-otp-slot" && sizes[0]
              ? sizes.map(String)
              : null;
          })
          .filter((sizes) => sizes !== null),
      );
    };
    await preview(page, "input-otp");
    expect(await typeOne()).toEqual([]);
    await preview(page, "input-otp", ":root { --otp-enter-scale: 0.8; }");
    const grown = await typeOne();
    expect(grown).toHaveLength(1);
    expect(grown[0]?.[0]).toMatch(/\* 0\.8\)|px/);
  });

  test("a popover grows from --overlay-enter-scale; 1 makes it only slide and fade", async ({
    page,
  }) => {
    const firstScale = async () =>
      page.getByRole("button", { name: "Share" }).evaluate(async (button) => {
        const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
        (button as HTMLElement).click();
        for (let i = 0; i < 30; i++) {
          await frame();
          const panel = document.querySelector("[data-slot=popover-content]");
          if (panel) return getComputedStyle(panel).scale;
        }
        return "missing";
      });
    await preview(page, "popover");
    const grown = scaleOf(await firstScale());
    expect(grown).toBeLessThan(1);
    expect(grown).toBeGreaterThanOrEqual(0.94);
    await preview(page, "popover", ":root { --overlay-enter-scale: 1; }");
    expect(scaleOf(await firstScale())).toBe(1);
  });

  test("an accordion opens over --expand-duration", async ({ page }) => {
    await preview(page, "accordion", ":root { --expand-duration: 400ms; }");
    const durations = await page
      .getByRole("button", { name: "Can I use Radix?" })
      .evaluate(async (trigger) => {
        const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
        (trigger as HTMLElement).click();
        await frame();
        await frame();
        return document
          .getAnimations()
          .filter((animation) => {
            const target = (animation.effect as KeyframeEffect | null)?.target as Element | null;
            return target?.matches("[data-slot=accordion-content]");
          })
          .map((animation) => Number(animation.effect?.getComputedTiming().duration));
      });
    expect(durations).toContain(400);
  });

  /**
   * The running moves of the elements matching a selector or their indicator pseudo-elements, as
   * when each ends: an indicator's edges set off at different times and land together.
   */
  const moves = (page: Page, selector: string) =>
    page.evaluate(
      (sel) =>
        document
          .getAnimations()
          .filter((animation) => {
            const effect = animation.effect as KeyframeEffect | null;
            const target = effect?.target as Element | null;
            const property = String((animation as CSSTransition).transitionProperty);
            return (
              target?.matches(sel) &&
              /translate|scale|width|--indicator-start|--indicator-end/.test(property)
            );
          })
          .map((animation) => Math.round(Number(animation.effect?.getComputedTiming().endTime))),
      selector,
    );

  test("the tabs and segmented control indicators move over --indicator-duration", async ({
    page,
  }) => {
    await preview(page, "tabs", ":root { --indicator-duration: 400ms; }");
    await page.getByRole("tab", { name: "Activity" }).first().click();
    await expect.poll(() => moves(page, "[data-slot=tabs-tab]")).toContain(400);

    await preview(page, "segmented-control", ":root { --indicator-duration: 400ms; }");
    await page.getByRole("radio", { name: "Month", exact: true }).click();
    await expect.poll(() => moves(page, "[data-slot=segmented-control-indicator]")).toContain(400);
  });

  test("with reduced motion the indicators jump", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await preview(page, "tabs", ":root { --indicator-duration: 400ms; }");
    await page.getByRole("tab", { name: "Activity" }).first().click();
    await page.waitForTimeout(100);
    expect(await moves(page, "[data-slot=tabs-tab]")).toEqual([]);
    await preview(page, "segmented-control", ":root { --indicator-duration: 400ms; }");
    await page.getByRole("radio", { name: "Month", exact: true }).click();
    await page.waitForTimeout(100);
    expect(await moves(page, "[data-slot=segmented-control-indicator]")).toEqual([]);
  });
});
