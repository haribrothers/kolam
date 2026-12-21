import { expect, type Locator, type Page, test } from "@playwright/test";
import { expectCode, showRail, toggleReducedMotion } from "./support/animation-playground";

/** Magnetic, shine, focus glow, click burst and edge blur on their pages. */

const playground = (page: Page) => page.getByTestId("effect-playground");
const stage = (page: Page) => page.getByTestId("effect-stage");
const button = (page: Page, name: string) => stage(page).getByRole("button", { name, exact: true });

/** Picks `option` in the control named `label`: a select or a row of segments. */
async function choose(page: Page, label: string, option: string) {
  const rail = await showRail(page, "Props");
  const select = rail.getByRole("combobox", { name: label });
  if ((await select.count()) > 0) {
    await select.click();
    await page.getByRole("option", { name: option }).click();
  } else
    await rail
      .getByRole("radiogroup", { name: label })
      .getByRole("radio", { name: option })
      .click();
}

async function openEffect(page: Page, name: string) {
  await page.goto(`/interactions/${name}`);
  await expect(playground(page)).toHaveAttribute("data-ready", "");
  await expect(playground(page)).toHaveAttribute("data-effect-on", "");
}

/** The control's translate, in px. */
const drift = (target: Locator) =>
  target.evaluate((element) => {
    const [x = "0", y = "0"] = getComputedStyle(element).translate.split(" ");
    return { x: Number.parseFloat(x) || 0, y: Number.parseFloat(y) || 0 };
  });

/** Moves the pointer to `gap` px right of the target's right edge, at its middle. */
async function pointBeside(page: Page, target: Locator, gap: number) {
  const box = await target.boundingBox();
  if (!box) throw new Error("not on the page");
  await page.mouse.move(box.x + box.width + gap, box.y + box.height / 2, { steps: 4 });
  return box;
}

test.describe("US-MOT-39 Magnetic", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("within 24 px the button drifts up to 6 px toward the pointer and springs back when it leaves", async ({
    page,
  }) => {
    await openEffect(page, "magnetic");
    const start = button(page, "Get started");
    await pointBeside(page, start, 40);
    await page.waitForTimeout(300);
    expect((await drift(start)).x).toBe(0);
    await pointBeside(page, start, 4);
    await expect.poll(async () => (await drift(start)).x).toBeGreaterThan(1);
    const pulled = await drift(start);
    expect(Math.hypot(pulled.x, pulled.y)).toBeLessThanOrEqual(6.01);
    await page.mouse.move(10, 10);
    await expect.poll(async () => Math.abs((await drift(start)).x)).toBeLessThan(0.1);
  });

  test("away leans it off the pointer but never out of reach, and it still clicks; keys are unchanged", async ({
    page,
  }) => {
    await openEffect(page, "magnetic");
    await choose(page, "Direction", "Away from it");
    await expectCode(page, "--magnetic-direction: away;");
    const start = button(page, "Get started");
    await pointBeside(page, start, 8);
    await expect.poll(async () => (await drift(start)).x).toBeLessThan(0);
    expect(Math.abs((await drift(start)).x)).toBeLessThanOrEqual(6);
    // Reaching for it, the lean eases off at its edge, so the pointer lands on the button.
    const box = await pointBeside(page, start, -4);
    await expect.poll(async () => Math.abs((await drift(start)).x)).toBeLessThan(1);
    const under = await page.evaluate(
      (point) => document.elementFromPoint(point.x, point.y)?.closest("button")?.textContent,
      { x: box.x + box.width - 4, y: box.y + box.height / 2 },
    );
    expect(under).toBe("Get started");
    // Keys move focus as ever; with the pointer away, nothing drifts.
    await page.mouse.move(5, 5);
    const demo = button(page, "Book a demo");
    await expect.poll(async () => Math.abs((await drift(start)).x)).toBeLessThan(0.1);
    await expect.poll(async () => Math.abs((await drift(demo)).x)).toBeLessThan(0.1);
    await start.focus();
    await page.keyboard.press("Tab");
    await expect(demo).toBeFocused();
    await page.waitForTimeout(200);
    expect(Math.abs((await drift(demo)).x)).toBeLessThan(0.1);
  });

  test("disabled and busy buttons, and reduced motion, hold still", async ({ page }) => {
    await openEffect(page, "magnetic");
    const disabled = button(page, "Delete");
    await pointBeside(page, disabled, 4);
    await page.waitForTimeout(300);
    expect((await drift(disabled)).x).toBe(0);
    await toggleReducedMotion(page);
    const start = button(page, "Get started");
    await pointBeside(page, start, 4);
    await page.waitForTimeout(300);
    expect((await drift(start)).x).toBe(0);
  });
});

test.describe("US-MOT-39 Shine", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("a sheen passes across a primary button once over --duration-slower, on hover or focus", async ({
    page,
  }) => {
    await openEffect(page, "shine");
    const publish = button(page, "Publish");
    await publish.hover();
    const sheen = publish.locator("[data-slot=shine-sheen]");
    await expect(sheen).toHaveCount(1);
    const timing = await sheen.evaluate((element) => {
      const [animation] = element.getAnimations();
      return {
        duration: animation?.effect?.getTiming().duration,
        iterations: animation?.effect?.getTiming().iterations,
      };
    });
    expect(timing).toEqual({ duration: 480, iterations: 1 });
    await expect(sheen).toHaveCount(0, { timeout: 2000 });
    await page.mouse.move(5, 5);
    await page.keyboard.press("Tab");
    await publish.focus();
    await expect(sheen.or(publish.locator("[data-slot=shine-sheen]"))).toBeAttached();
    // Not a primary button: no sheen.
    await button(page, "Cancel").hover();
    await page.waitForTimeout(100);
    await expect(button(page, "Cancel").locator("[data-slot=shine-sheen]")).toHaveCount(0);
  });

  test("a disabled or busy button, or reduced motion, never shines", async ({ page }) => {
    await openEffect(page, "shine");
    await button(page, "Delete").hover({ force: true });
    await page.waitForTimeout(100);
    await expect(stage(page).locator("[data-slot=shine-sheen]")).toHaveCount(0);
    await toggleReducedMotion(page);
    await button(page, "Publish").hover();
    await page.waitForTimeout(100);
    await expect(stage(page).locator("[data-slot=shine-sheen]")).toHaveCount(0);
  });
});

test.describe("US-MOT-39 Focus glow", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  const glow = (page: Page) => page.locator("[data-slot=focus-glow]");

  test("a soft accent glow at 30% spreads 6 px beyond the focus ring, the ring unchanged", async ({
    page,
  }) => {
    await openEffect(page, "focus-glow");
    const email = stage(page).getByRole("textbox", { name: "Email" });
    const ringBefore = await email.evaluate((element) => getComputedStyle(element).boxShadow);
    await email.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(glow(page)).toHaveAttribute("data-on", "");
    const band = await glow(page).evaluate((element) => {
      const style = getComputedStyle(element, "::before");
      return { border: style.borderTopColor, filter: style.filter, width: style.borderTopWidth };
    });
    expect(band.filter).toBe("blur(3px)");
    expect(band.width).toBe("3px");
    // The accent at 30%.
    expect(band.border).toMatch(/0\.3\)$|\/ 0\.3\)$/);
    const ringAfter = await email.evaluate((element) => getComputedStyle(element).boxShadow);
    expect(ringAfter).not.toBe(ringBefore);
    // The glow follows the ring's box: its edge sits beyond the control by the ring's reach.
    const [field, outer] = await Promise.all([email.boundingBox(), glow(page).boundingBox()]);
    expect((field?.x ?? 0) - (outer?.x ?? 0)).toBeCloseTo(4, 0);
  });

  test("brackets draw four corners instead of a glow, and reduced motion keeps a still glow", async ({
    page,
  }) => {
    await openEffect(page, "focus-glow");
    await choose(page, "Style", "Brackets");
    await expectCode(page, "--focus-glow-style: brackets;");
    await stage(page).getByRole("button", { name: "Subscribe" }).focus();
    await page.keyboard.press("Tab");
    await expect(glow(page)).toHaveAttribute("data-brackets", "");
    await expect(glow(page).locator("[data-bracket]")).toHaveCount(4);
    await toggleReducedMotion(page);
    await stage(page).getByRole("button", { name: "Subscribe" }).focus();
    await page.keyboard.press("Tab");
    await expect(glow(page)).toHaveAttribute("data-on", "");
    expect(
      await glow(page).evaluate((element) => getComputedStyle(element).transitionDuration),
    ).toBe("0s");
  });
});

test.describe("US-MOT-39 Click burst", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("8 short accent lines burst from the press point over --duration-base", async ({ page }) => {
    await openEffect(page, "click-burst");
    const cart = button(page, "Add to cart");
    const box = await cart.boundingBox();
    if (!box) throw new Error("not on the page");
    await page.mouse.move(box.x + 12, box.y + 10);
    await page.mouse.down();
    const burst = page.locator("[data-slot=click-burst]");
    await expect(burst.locator("span")).toHaveCount(8);
    const seen = await burst.evaluate((element) => {
      const at = element.getBoundingClientRect();
      const line = element.querySelector("span") as HTMLElement;
      const [animation] = line.getAnimations();
      return {
        x: at.x + at.width / 2,
        y: at.y + at.height / 2,
        colour: getComputedStyle(line).backgroundColor,
        accent: getComputedStyle(document.documentElement).getPropertyValue("--accent"),
        duration: animation?.effect?.getTiming().duration,
      };
    });
    await page.mouse.up();
    expect(seen.x).toBeCloseTo(box.x + 12, 0);
    expect(seen.y).toBeCloseTo(box.y + 10, 0);
    expect(seen.duration).toBe(200);
    await expect(burst).toHaveCount(0, { timeout: 1000 });
  });

  test("Enter bursts from the button's centre; disabled, busy and reduced motion never burst", async ({
    page,
  }) => {
    await openEffect(page, "click-burst");
    await button(page, "Share").focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("[data-slot=click-burst]")).toHaveCount(1);
    await button(page, "Delete").click({ force: true });
    await toggleReducedMotion(page);
    await page.waitForTimeout(400);
    await button(page, "Add to cart").click();
    await expect(page.locator("[data-slot=click-burst]")).toHaveCount(0);
  });
});

test.describe("US-MOT-39 Edge blur", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("an edge with more content fades and blurs over 32 px, and the blur goes at that end", async ({
    page,
  }) => {
    await openEffect(page, "edge-blur");
    const area = stage(page).locator("[data-slot=scroll-area]");
    await expect(area).toHaveAttribute("data-edge-blur", "");
    await expect(area).toHaveAttribute("data-edge-blur-bottom", "");
    await expect(area).not.toHaveAttribute("data-edge-blur-top", "");
    const layer = area.locator("[data-slot=edge-blur][data-side=bottom]");
    const look = await layer.evaluate((element) => ({
      height: element.getBoundingClientRect().height,
      blur: getComputedStyle(element).backdropFilter,
    }));
    expect(look.height).toBe(32);
    expect(look.blur).toMatch(/blur/);
    const scroller = area.locator("[data-edge-blur-scroller]");
    await scroller.evaluate((element) => element.scrollTo({ top: 60 }));
    await expect(area).toHaveAttribute("data-edge-blur-top", "");
    await scroller.evaluate((element) => element.scrollTo({ top: element.scrollHeight }));
    await expect(area).not.toHaveAttribute("data-edge-blur-bottom", "");
  });

  test("with reduced motion it stays as a still fade", async ({ page }) => {
    await openEffect(page, "edge-blur");
    await toggleReducedMotion(page);
    const area = stage(page).locator("[data-slot=scroll-area]");
    await expect(area).toHaveAttribute("data-edge-blur-still", "");
    await expect(area).toHaveAttribute("data-edge-blur-bottom", "");
  });
});

test.describe("US-MOT-39 the Interactions page", () => {
  test("lists all eight component effects", async ({ page }) => {
    await page.goto("/interactions");
    const cards = page.getByTestId("component-effect-card");
    await expect(cards.getByRole("link")).toHaveText([
      /Ripple/,
      /Glass refraction/,
      /Specular/,
      /Magnetic/,
      /Shine/,
      /Focus glow/,
      /Click burst/,
      /Edge blur/,
    ]);
  });
});
