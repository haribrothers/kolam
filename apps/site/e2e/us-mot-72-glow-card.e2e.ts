import { expect, type Locator, type Page, test } from "@playwright/test";
import type { z } from "zod";
import { controls } from "../../../packages/ui/src/glow-card/controls";
import { controlsByLight } from "../../../packages/ui/src/glow-card/looks";
import { glowCardPresets } from "../../../packages/ui/src/glow-card/presets";
import { expectCode, openAnimation, showRail } from "./support/animation-playground";
import { libraryViewport } from "./support/library-rules";
import { lookAfter, passes, unhurried } from "./support/page-clock";
import { apart, lightness, onStage, patches, speedOf } from "./support/patches";
import { textContrast } from "./support/quiet";

const address = "/effects/glow-card/playground";
const dotted = Object.entries(glowCardPresets)
  .filter(([, preset]) => "light" in preset && preset.light === "pulli")
  .map(([name]) => name);
const soft = Object.keys(glowCardPresets).filter((name) => !dotted.includes(name));

async function open(page: Page, query: string) {
  await unhurried(page);
  await openAnimation(page, `${address}?${query}`);
  const card = onStage(page, "glow-card");
  await expect(card).toBeVisible();
  return card;
}

/** The card's picture with its words hidden, so only the light is compared. */
async function bare(card: Locator, across = 48, down = 27) {
  await card.evaluate((element) => {
    for (const child of element.children)
      if (!child.matches("[aria-hidden=true]")) (child as HTMLElement).style.opacity = "0";
  });
  const picture = await patches(card, across, down);
  await card.evaluate((element) => {
    for (const child of element.children) (child as HTMLElement).style.removeProperty("opacity");
  });
  return picture;
}

/** How much of the card shows dots: the share of patches lit above its plain surface. */
async function covered(card: Locator, ground: number[][]) {
  const now = await bare(card, 48, 27);
  const lit = now.filter((rgb, i) => apart([rgb], [ground[i] ?? rgb]) > 6);
  return lit.length / now.length;
}

/**
 * How much fine dot detail each part of the card shows: the mean step in lightness between
 * neighbouring pixels. Dots make it high; a smooth light, however bright, leaves it near nought.
 */
async function sparkle(card: Locator) {
  await card.evaluate((element) => {
    for (const child of element.children)
      if (!child.matches("[aria-hidden=true]")) (child as HTMLElement).style.opacity = "0";
  });
  const shot = await card.screenshot({ animations: "allow", scale: "css" });
  await card.evaluate((element) => {
    for (const child of element.children) (child as HTMLElement).style.removeProperty("opacity");
  });
  return card.evaluate(async (_, base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const [w, h] = [image.width, image.height];
    const pen = new OffscreenCanvas(w, h).getContext("2d") as OffscreenCanvasRenderingContext2D;
    pen.drawImage(image, 0, 0);
    const { data } = pen.getImageData(0, 0, w, h);
    const light = (i: number) =>
      0.3 * (data[i] ?? 0) + 0.6 * (data[i + 1] ?? 0) + 0.1 * (data[i + 2] ?? 0);
    const part = (from: number, to: number) => {
      let [sum, count] = [0, 0];
      for (let y = Math.round(h * 0.1); y < h * 0.9; y++)
        for (let x = Math.round(w * from); x < w * to - 1; x++) {
          const i = (y * w + x) * 4;
          sum += Math.abs(light(i) - light(i + 4));
          count++;
        }
      return sum / count;
    };
    return { left: part(0.02, 0.25), middle: part(0.375, 0.625), right: part(0.75, 0.98) };
  }, shot.toString("base64"));
}

/** Puts the pointer just outside the card, then in it at a share of its width and height. */
async function enter(page: Page, card: Locator, x = 0.5, y = 0.5) {
  const box = await card.boundingBox();
  if (!box) throw new Error("no box");
  await page.mouse.move(box.x - 40, box.y + box.height * y);
  await page.mouse.move(box.x + box.width * x, box.y + box.height * y, { steps: 4 });
  return box;
}
const leave = async (page: Page, card: Locator) => {
  const box = await card.boundingBox();
  if (!box) throw new Error("no box");
  await page.mouse.move(box.x + box.width + 120, box.y - 120);
};

/** The card at the first moment, 100 ms apart, that this part of it shows dots. */
async function opening(page: Page, card: Locator, part: "left" | "middle") {
  for (let i = 0; i < 40; i++) {
    const now = await lookAfter(
      page,
      async () => {},
      100,
      () => sparkle(card),
    );
    if (now[part] > 1.5) return now;
  }
  throw new Error(`No dots in the ${part} of the card.`);
}

test.describe("US-MOT-72 glow-card: the pulli light", () => {
  test.use({ colorScheme: "dark" });

  test("soft stays the default and is unchanged: a glow and no dots, which load only when used", async ({
    page,
  }) => {
    const card = await open(page, "");
    await expect(card).not.toHaveAttribute("data-light");
    await enter(page, card);
    await expect(card.locator("canvas")).toHaveCount(0);
    await expect(card.locator("[data-pulli]")).toHaveCount(0);
    const dots = await open(page, "light=pulli");
    await expect(dots).toHaveAttribute("data-light", "pulli");
    await expect(dots.locator("canvas")).toHaveCount(0);
    await enter(page, dots);
    await expect(dots.locator("[data-pulli=open] canvas")).toHaveCount(1);
  });

  test("when hovered, small dots spread over the surface from the centre", async ({ page }) => {
    const card = await open(page, "light=pulli&spreadTime=3");
    await enter(page, card);
    // Part way, the middle shows dots and the far sides don't yet.
    const early = await opening(page, card, "middle");
    expect(early.left + early.right).toBeLessThan(early.middle);
    await expect
      .poll(
        async () => {
          const now = await sparkle(card);
          return Math.min(now.left, now.right);
        },
        { timeout: 30_000 },
      )
      .toBeGreaterThan(1.5);
  });

  test("when the pointer leaves, the sides empty before the middle", async ({ page }) => {
    const card = await open(page, "light=pulli&spreadTime=1");
    // The dots are taken away a while after they have closed, by the real clock, so each closing
    // is looked at once.
    const ahead: number[] = [];
    for (const ms of [300, 450, 600, 750]) {
      await enter(page, card);
      await passes(page, 1_300);
      const now = await lookAfter(
        page,
        () => leave(page, card),
        ms,
        () => sparkle(card),
      );
      ahead.push(now.middle - (now.left + now.right) / 2);
    }
    expect(Math.max(...ahead)).toBeGreaterThan(1);
    await expect
      .poll(async () => Math.max(...Object.values(await sparkle(card))), { timeout: 30_000 })
      .toBeLessThan(0.2);
  });

  test("from pointer, they spread from where the pointer came in", async ({ page }) => {
    const card = await open(page, "light=pulli&spreadTime=3&from=pointer");
    await enter(page, card, 0.08, 0.5);
    const early = await opening(page, card, "left");
    expect(early.right).toBeLessThan(early.left);
  });

  test("keyboard focus opens them, and they stay behind the text at 4.5:1", async ({ page }) => {
    const card = await open(page, "light=pulli");
    const ground = await bare(card);
    await card.evaluate((element) => {
      const link = document.createElement("a");
      link.href = "#card";
      link.textContent = "Read more";
      element.append(link);
    });
    await card.getByRole("link", { name: "Read more" }).focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(card.locator("[data-pulli]")).toHaveAttribute("data-pulli", "open");
    await expect.poll(() => covered(card, ground), { timeout: 30_000 }).toBeGreaterThan(0.5);
  });

  test("with trigger click, a click opens them and the next closes them", async ({ page }) => {
    const card = await open(page, "light=pulli&trigger=click");
    await enter(page, card);
    await expect(card.locator("[data-pulli]")).toHaveCount(0);
    await card.click();
    await expect(card.locator("[data-pulli]")).toHaveAttribute("data-pulli", "open");
    await card.click();
    await expect(card.locator("[data-pulli]")).toHaveAttribute("data-pulli", "closed");
  });

  test("each dot twinkles at its own pace, so the surface shimmers and never reads as a flat pattern", async ({
    page,
  }) => {
    const card = await open(page, "light=pulli&trigger=always");
    await passes(page, 1_500);
    const [one, two] = [
      await bare(card, 96, 54),
      await (async () => {
        await passes(page, 500);
        return bare(card, 96, 54);
      })(),
    ];
    expect(apart(one, two)).toBeGreaterThan(0.5);
    // Not a flat pattern: the lit patches differ a good deal from each other.
    const light = lightness(one);
    const average = light.reduce((a, b) => a + b, 0) / light.length;
    const spread = Math.sqrt(light.reduce((a, b) => a + (b - average) ** 2, 0) / light.length);
    expect(spread).toBeGreaterThan(4);
  });

  test("dots near the pointer swell and brighten, and a click sends a ring of brighter dots outward", async ({
    page,
  }) => {
    const card = await open(page, "light=pulli&trigger=always&twinkle=0");
    const at = (picture: number[], x: number, y: number) =>
      picture[Math.round(y * 11) * 24 + Math.round(x * 23)] ?? 0;
    await leave(page, card);
    await passes(page, 1_500);
    const away = lightness(await bare(card, 24, 12));
    const box = await enter(page, card, 0.75, 0.3);
    await passes(page, 1_500);
    const near = lightness(await bare(card, 24, 12));
    expect(at(near, 0.75, 0.3)).toBeGreaterThan(at(away, 0.75, 0.3) + 15);
    const before = await bare(card, 24, 12);
    await page.mouse.click(box.x + box.width * 0.75, box.y + box.height * 0.3);
    await passes(page, 250);
    expect(apart(before, await bare(card, 24, 12))).toBeGreaterThan(1);
  });

  for (const scheme of ["light", "dark"] as const)
    test(`the text stays at 4.5:1 over every preset's dots (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      for (const name of dotted) {
        const card = await open(page, `preset=${name}&trigger=always`);
        // Each line as wide as its words, so what is measured is what sits under the text.
        await card.evaluate((element) => {
          for (const line of element.querySelectorAll<HTMLElement>(":scope > span"))
            line.style.alignSelf = "flex-start";
        });
        await passes(page, 1_500);
        for (const index of [0, 1]) {
          await card.evaluate((element, i) => {
            for (const child of element.querySelectorAll("[data-quiet]"))
              child.removeAttribute("data-quiet");
            element.querySelectorAll(":scope > span")[i]?.setAttribute("data-quiet", "");
          }, index);
          expect
            .soft(await textContrast(card), `${name}, line ${index + 1}`)
            .toBeGreaterThanOrEqual(4.5);
        }
      }
    });

  test("every preset looks clearly different from its neighbours", async ({ page }) => {
    const seen: [string, number[][]][] = [];
    for (const name of [...soft, ...dotted]) {
      const card = await open(page, `preset=${name}&trigger=always`);
      await enter(page, card);
      await passes(page, 1_500);
      const picture = await bare(card);
      for (const [other, one] of seen)
        expect.soft(apart(one, picture), `${name} and ${other}`).toBeGreaterThan(2);
      seen.push([name, picture]);
    }
  });

  test("every pulli control changes the picture", async ({ page }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: "reduce" });
    // How they move and answer can't show in a still frame; the tests above look at them.
    const moving = ["light", "trigger", "from", "spreadTime", "twinkle", "swell", "clickEffect"];
    const shown = (controlsByLight.pulli ?? []).filter((name) => !moving.includes(name));
    const rest = await bare(await open(page, "light=pulli&trigger=always"), 96, 54);
    for (const name of shown) {
      const field = (
        controls.shape[name as keyof typeof controls.shape] as z.ZodDefault
      ).unwrap() as {
        options?: string[];
        minValue?: number | null;
        maxValue?: number | null;
      };
      const values = /^color|^glow$/.test(name)
        ? ["%2300ff66"]
        : (field.options ?? [field.minValue, field.maxValue]);
      let most = 0;
      for (const value of values) {
        const card = await open(page, `light=pulli&trigger=always&${name}=${value}`);
        await passes(page, 300);
        most = Math.max(most, apart(rest, await bare(card, 96, 54)));
      }
      expect.soft(most, name).toBeGreaterThan(0.25);
    }
  });

  test("with reduced motion they show at once and hold still", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const card = await open(page, "light=pulli");
    const ground = await bare(card);
    await enter(page, card);
    await expect.poll(() => covered(card, ground), { timeout: 2_000 }).toBeGreaterThan(0.6);
    const first = await bare(card);
    await passes(page, 600);
    expect(apart(first, await bare(card))).toBe(0);
  });

  test("shows a still sheet of dots without WebGL2, and no error", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.addInitScript(() => {
      const own = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        kind: string,
        ...rest: unknown[]
      ) {
        return kind === "webgl2"
          ? null
          : (own as (...all: unknown[]) => unknown).call(this, kind, ...rest);
      } as typeof own;
    });
    const card = await open(page, "light=pulli");
    await enter(page, card);
    await expect(card.locator("[data-fallback]")).toBeVisible();
    await expect(card.locator("canvas")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test.describe("US-MOT-72 glow-card: its playground", () => {
  test.use({ viewport: libraryViewport });

  test("shows only the controls each light uses", async ({ page }) => {
    await openAnimation(page, address);
    const rail = await showRail(page, "Props");
    const shown = () =>
      rail.locator("[data-control]").evaluateAll((list) =>
        list
          .map((one) => one.getAttribute("data-control") ?? "")
          .filter((name) => name !== "preset")
          .sort(),
      );
    await expect.poll(shown).toEqual([...(controlsByLight.soft ?? [])].sort());
    const choice = { name: "Pulli", exact: true };
    const side = rail.getByRole("radiogroup", { name: "Light", exact: true });
    if (await side.count()) await side.getByRole("radio", choice).click();
    else {
      await rail.getByRole("combobox", { name: "Light", exact: true }).click();
      await page.getByRole("option", choice).click();
    }
    await expect(onStage(page, "glow-card")).toHaveAttribute("data-light", "pulli");
    await expect(rail.getByRole("combobox", { name: "Preset" })).toHaveText("Rangoli powder");
    await expect.poll(shown).toEqual([...(controlsByLight.pulli ?? [])].sort());
    await expectCode(page, '<GlowCard preset="rangoli-powder">');
  });
});

test.describe("US-MOT-72 glow-card: every style and preset keeps its speed", () => {
  test.describe.configure({ mode: "default", retries: 0 });
  test.use({ viewport: { width: 1280, height: 800 }, colorScheme: "dark" });

  const runs = [
    { name: "soft", query: "light=soft" },
    { name: "pulli opening and closing", query: "light=pulli&spreadTime=0.5", sweep: true },
    { name: "pulli open", query: "light=pulli&trigger=always" },
    ...dotted.map((name) => ({ name: `preset ${name}`, query: `preset=${name}&trigger=always` })),
  ];
  for (const { name, query, sweep } of runs)
    test(`${name} keeps 50 fps for 5 s with no long task @perf`, async ({ page }) => {
      const card = await open(page, query);
      const box = await enter(page, card, 0.6, 0.4);
      await passes(page, 500);
      const renderer = await page.evaluate(() => {
        const gl = document.createElement("canvas").getContext("webgl2");
        const info = gl?.getExtension("WEBGL_debug_renderer_info");
        return info ? String(gl?.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "unknown";
      });
      // The pointer goes in and out the whole time, so the wave opens and closes while measured.
      const moving = sweep
        ? (async () => {
            for (let i = 0; i < 10; i++) {
              await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, {
                steps: 3,
              });
              await passes(page, 250);
              await page.mouse.move(box.x + box.width + 60, box.y - 60, { steps: 3 });
              await passes(page, 250);
            }
          })()
        : Promise.resolve();
      const [{ fps, longest, size }] = await Promise.all([speedOf(page, card), moving]);
      test.info().annotations.push({
        type: "measured",
        description: `${Math.round(fps)} fps, longest task ${Math.round(longest)} ms, ${size}, ${renderer}`,
      });
      expect.soft(fps, `frames a second at ${size}`).toBeGreaterThanOrEqual(50);
      expect.soft(longest, "the longest task, in ms").toBeLessThanOrEqual(50);
    });
});
