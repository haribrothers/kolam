import { expect, type Locator, type Page, test } from "@playwright/test";
import type { z } from "zod";
import { controls } from "../../../packages/ui/src/pulli-field/controls";
import { controlsByLens } from "../../../packages/ui/src/pulli-field/looks";
import { pulliFieldHomes, pulliFieldPresets } from "../../../packages/ui/src/pulli-field/presets";
import { expectCode, openAnimation, showRail } from "./support/animation-playground";
import { libraryViewport } from "./support/library-rules";
import { lookAfter, passes } from "./support/page-clock";
import { apart, drawing, lightness, onStage, patches, speedOf } from "./support/patches";
import { textContrast } from "./support/quiet";
import { openAlone } from "./support/shader-styles";

const address = "/backgrounds/pulli-field/playground";
const lenses = ["magnify", "pinch"] as const;
const all = Object.keys(pulliFieldPresets);
const withLens = Object.entries(pulliFieldPresets)
  .filter(([, preset]) => "lens" in preset)
  .map(([name]) => name);
/** Each style the story names: the two lenses, press and hold, and the arrangements. */
const styles: Record<string, string> = {
  magnify: "lens=magnify",
  pinch: "lens=pinch",
  hexagon: "lens=magnify&arrangement=hexagon",
  spiral: "lens=magnify&arrangement=spiral",
  scatter: "lens=magnify&arrangement=scatter",
};

/**
 * The field's picture at full size, with its text hidden, as the lightness of each pixel. It is
 * worked out in the page and sent as one flat list, which is quick enough to poll.
 */
async function look(field: Locator) {
  const shot = await field.screenshot({
    animations: "allow",
    scale: "css",
    style: "[data-testid=frame-rate]{visibility:hidden!important}",
  });
  const { width, height, light } = await field.evaluate(async (_, base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const [w, h] = [image.width, image.height];
    const pen = new OffscreenCanvas(w, h).getContext("2d") as OffscreenCanvasRenderingContext2D;
    pen.drawImage(image, 0, 0);
    const { data } = pen.getImageData(0, 0, w, h);
    const list = new Array<number>(w * h);
    for (let i = 0; i < w * h; i++)
      list[i] = Math.round(
        0.3 * (data[i * 4] ?? 0) + 0.6 * (data[i * 4 + 1] ?? 0) + 0.1 * (data[i * 4 + 2] ?? 0),
      );
    return { width: w, height: h, light: list };
  }, shot.toString("base64"));
  return { width, height, light, at: (x: number, y: number) => light[y * width + x] ?? 0 };
}
type Look = Awaited<ReturnType<typeof look>>;

/**
 * Where the dots along a row of pixels are brightest: the middle of each dot. The row is smoothed
 * first, so a large dot with a flat top counts once.
 */
const peaks = ({ width, at }: Look, y: number, from = 0, to = width) => {
  const soft = (x: number) =>
    (at(x - 2, y) + at(x - 1, y) + at(x, y) + at(x + 1, y) + at(x + 2, y)) / 5;
  const found: number[] = [];
  for (let x = Math.max(3, from); x < Math.min(width - 3, to); x++) {
    const here = soft(x);
    if (here > 30 && here >= soft(x - 1) && here > soft(x + 1)) found.push(x);
  }
  return found;
};
/** The mean colour of the lit pixels in a corner of the field, 80 px square. */
const cornerColour = (
  picture: number[][],
  width: number,
  height: number,
  right: boolean,
  low: boolean,
) => {
  const sum = [0, 0, 0];
  let count = 0;
  for (let y = low ? height - 80 : 0; y < (low ? height : 80); y++)
    for (let x = right ? width - 80 : 0; x < (right ? width : 80); x++) {
      const [r = 0, g = 0, b = 0] = picture[y * width + x] ?? [];
      if (0.3 * r + 0.6 * g + 0.1 * b <= 40) continue;
      [sum[0], sum[1], sum[2], count] = [
        (sum[0] ?? 0) + r,
        (sum[1] ?? 0) + g,
        (sum[2] ?? 0) + b,
        count + 1,
      ];
    }
  return sum.map((part) => part / Math.max(1, count));
};
/** The row of dots nearest `y`, where they are brightest. */
const dotRow = (seen: Look, y: number) => {
  let [best, most] = [y, -1];
  for (let row = Math.max(0, y - 12); row < Math.min(seen.height, y + 12); row++) {
    const sum = Array.from({ length: seen.width }, (_, x) => seen.at(x, row)).reduce(
      (a, b) => a + b,
      0,
    );
    if (sum > most) [best, most] = [row, sum];
  }
  return best;
};
/** The middle of what is almost white, which is the lens. */
const lensAt = ({ width, light }: Look) => {
  let [x, y, count] = [0, 0, 0];
  for (const [i, value] of light.entries())
    if (value > 200) [x, y, count] = [x + (i % width), y + Math.floor(i / width), count + 1];
  return count ? { x: x / count, y: y / count, count } : { x: -1000, y: -1000, count };
};
const gaps = (list: number[]) => list.slice(1).map((x, i) => x - (list[i] ?? 0));
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);

test.describe("US-MOT-72 pulli-field: what a lens shows", () => {
  test.use({ colorScheme: "dark", reducedMotion: "reduce" });

  test("magnify: a fine grid of small dots about 14 px apart fills the box edge to edge, its colour running from one corner to the other", async ({
    page,
  }) => {
    const field = await openAlone(page, "pulli-field", "lens=magnify&quietZone=off");
    const seen = await look(field);
    const row = dotRow(seen, 12);
    const found = peaks(seen, row);
    expect(mean(gaps(found))).toBeGreaterThan(12);
    expect(mean(gaps(found))).toBeLessThan(16);
    // From edge to edge, with no empty stretch.
    expect(found[0]).toBeLessThan(16);
    expect(found.at(-1)).toBeGreaterThan(seen.width - 16);
    expect(Math.max(...gaps(found))).toBeLessThan(20);
    // The colour of the dots in the top left corner is not that of those in the bottom right.
    const picture = await patches(field, seen.width, seen.height);
    const [first, last] = [false, true].map((far) =>
      cornerColour(picture, seen.width, seen.height, far, far),
    );
    expect(apart([first ?? []], [last ?? []])).toBeGreaterThan(10);
  });

  test("magnify: under the lens the dots spread apart evenly, grow and turn almost white in the middle with a soft glow on the ground, and those round its rim crowd together", async ({
    page,
  }) => {
    const field = await openAlone(page, "pulli-field", "lens=magnify&quietZone=off");
    const seen = await look(field);
    const lens = lensAt(seen);
    expect(lens.count).toBeGreaterThan(200);
    const row = dotRow(seen, Math.round(lens.y));
    const found = peaks(seen, row);
    const near = gaps(found.filter((x) => Math.abs(x - lens.x) < 70));
    // Spread apart, and evenly so in the middle.
    expect(Math.min(...near)).toBeGreaterThan(20);
    expect(Math.max(...near) - Math.min(...near)).toBeLessThan(10);
    // Crowded round the rim, closer than at rest.
    const rim = gaps(found.filter((x) => Math.abs(x - lens.x) > 120));
    expect(Math.min(...rim)).toBeLessThan(10);
    // The ground between the dots glows under the lens and not away from it.
    const ground = (x: number) =>
      Math.min(...Array.from({ length: 24 }, (_, i) => seen.at(x, row + i - 12)));
    const middle = Math.round(lens.x + (near.length ? (near[0] ?? 0) / 2 : 10));
    expect(ground(middle)).toBeGreaterThan(
      ground(lens.x > seen.width / 2 ? 20 : seen.width - 20) + 8,
    );
  });

  test("pinch: draws the dots inward, crowded and bright at the lens", async ({ page }) => {
    const field = await openAlone(page, "pulli-field", "lens=pinch&quietZone=off");
    const seen = await look(field);
    const lens = lensAt(seen);
    expect(lens.count).toBeGreaterThan(30);
    const found = peaks(seen, dotRow(seen, Math.round(lens.y)));
    const middle = gaps(found.filter((x) => Math.abs(x - lens.x) < 30));
    const far = gaps(found.filter((x) => Math.abs(x - lens.x) > 300));
    expect(mean(middle)).toBeLessThan(mean(far) * 0.7);
  });

  test("none, the default, keeps the grid of dots that ripples in waves", async ({ page }) => {
    await openAnimation(page, address);
    const field = onStage(page, "pulli-field");
    await expect(field).not.toHaveAttribute("data-lens");
    await expect(field.locator("canvas")).toHaveCount(0);
    await expect(field.locator("[aria-hidden] > span")).toHaveCount(15 * 9);
  });

  test("each style and arrangement is told apart at a glance", async ({ page }) => {
    const seen: [string, number[][]][] = [];
    for (const [name, query] of Object.entries(styles)) {
      const field = await openAlone(page, "pulli-field", `${query}&quietZone=off`);
      const picture = await patches(field, 120, 68);
      for (const [other, one] of seen)
        expect.soft(apart(one, picture), `${name} and ${other}`).toBeGreaterThan(3);
      seen.push([name, picture]);
    }
  });

  test("every lens preset looks clearly different from the others and from the plain grid", async ({
    page,
  }) => {
    const seen: [string, number[][]][] = [];
    // The plain grid's own presets differ in how they move, which a still frame can't show.
    for (const name of [all[0] ?? "courtyard", ...withLens]) {
      await openAnimation(page, `${address}?preset=${name}&quietZone=off`);
      const field = onStage(page, "pulli-field");
      // The plain grid is made of elements, not drawn on a canvas.
      if (withLens.includes(name)) await drawing(field);
      else await expect(field.locator("[aria-hidden] > span").first()).toBeVisible();
      const picture = await patches(field, 48, 27);
      for (const [other, one] of seen)
        expect.soft(apart(one, picture), `${name} and ${other}`).toBeGreaterThan(3);
      seen.push([name, picture]);
    }
  });

  for (const lens of lenses)
    test(`${lens}: every control it shows changes the picture`, async ({ page }) => {
      test.slow();
      // How it moves and answers can't show in a still frame; tests below look at them.
      const moving = ["lens", "waveSpeed", "paused", "clickRipple", "holdToZoom"];
      const shown = (controlsByLens[lens] ?? []).filter(
        (name) => !moving.includes(name) && !name.startsWith("quiet"),
      );
      const rest = await patches(
        await openAlone(page, "pulli-field", `lens=${lens}&quietZone=off`),
        96,
        54,
      );
      for (const name of shown) {
        const field = (
          controls.shape[name as keyof typeof controls.shape] as z.ZodDefault
        ).unwrap() as {
          options?: string[];
          minValue?: number | null;
          maxValue?: number | null;
        };
        const values = /^color\d|Color$/.test(name)
          ? ["%2300ff66"]
          : (field.options ??
            (typeof field.minValue === "number" && typeof field.maxValue === "number"
              ? // The middle too, for an angle whose ends are the same.
                [field.minValue, (field.minValue + field.maxValue) / 2, field.maxValue]
              : [true, false]));
        let most = 0;
        for (const value of values) {
          const one = await openAlone(
            page,
            "pulli-field",
            `lens=${lens}&quietZone=off&${name}=${value}`,
          );
          most = Math.max(most, apart(rest, await patches(one, 96, 54)));
        }
        expect.soft(most, name).toBeGreaterThan(0.25);
      }
    });

  test("holds one still frame with reduced motion, the same each time, that the pointer leaves alone", async ({
    page,
  }) => {
    const frames: number[][][] = [];
    for (const time of [0, 1]) {
      const field = await openAlone(page, "pulli-field", "lens=magnify&clickRipple=true");
      await expect(field).toHaveAttribute("data-still", "");
      const before = await patches(field, 48, 27);
      await field.hover({ position: { x: 100, y: 100 } });
      await field.click({ position: { x: 140, y: 120 } });
      await passes(page, 300);
      expect(apart(before, await patches(field, 48, 27)), String(time)).toBe(0);
      frames.push(before);
    }
    expect(frames[0]).toEqual(frames[1]);
  });

  for (const scheme of ["light", "dark"] as const)
    test(`leaves the text readable over every lens preset (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      for (const name of withLens) {
        await openAnimation(page, `${address}?preset=${name}`);
        const field = onStage(page, "pulli-field");
        await drawing(field);
        await expect
          .poll(() => textContrast(field), { message: name, timeout: 30_000 })
          .toBeGreaterThanOrEqual(4.5);
      }
    });
});

test.describe("US-MOT-72 pulli-field: the pointer, a click and press and hold", () => {
  test.use({ colorScheme: "dark" });

  const open = async (page: Page, query = "") => {
    const field = await openAlone(page, "pulli-field", `lens=magnify&quietZone=off${query}`);
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    return { field, box };
  };

  test("it glides after the pointer, and eases away when the pointer leaves", async ({ page }) => {
    const { field, box } = await open(page);
    const target = { x: box.width * 0.22, y: box.height * 0.35 };
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.move(box.x + target.x, box.y + target.y, { steps: 10 });
    const off = async () => {
      const lens = lensAt(await look(field));
      return Math.hypot(lens.x - target.x, lens.y - target.y);
    };
    await expect.poll(off, { timeout: 30_000 }).toBeLessThan(30);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 150);
    await expect.poll(off, { timeout: 30_000 }).toBeGreaterThan(80);
  });

  test("a click sends a ring of light through the dots", async ({ page }) => {
    const { field, box } = await open(page, "&clickRipple=true");
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await passes(page, 2_500);
    const now = () => patches(field, 48, 27);
    const changes = async (act: () => Promise<unknown>, ms: number) => {
      const before = await now();
      return apart(before, await lookAfter(page, act, ms, now));
    };
    const click = () => page.mouse.down().then(() => page.mouse.up());
    // The lens keeps gliding a little, so a click is weighed against what that alone does.
    const added: number[] = [];
    for (const ms of [150, 300, 450]) {
      const drift = await changes(async () => {}, ms);
      added.push((await changes(click, ms)) - drift);
      // The ring has gone before the next one starts.
      await passes(page, 2_000);
    }
    expect(Math.max(...added)).toBeGreaterThan(0.4);
  });

  test("press and hold looks closer, and letting go eases back", async ({ page }) => {
    const { field, box } = await open(page);
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await passes(page, 3_000);
    // In 4 px patches, so a lens a pixel to one side counts the same.
    const area = async () => {
      const box = await field.boundingBox();
      const across = Math.round((box?.width ?? 4) / 4);
      const down = Math.round((box?.height ?? 4) / 4);
      return lightness(await patches(field, across, down)).filter((value) => value > 110).length;
    };
    const rest = await area();
    await page.mouse.down();
    await expect.poll(area, { timeout: 30_000 }).toBeGreaterThan(rest * 1.3);
    await page.mouse.up();
    await expect.poll(area, { timeout: 30_000 }).toBeLessThan(rest * 1.15);
  });

  test("a tap on a touch screen brings the lens there", async ({ browser }) => {
    const context = await browser.newContext({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 844 },
      colorScheme: "dark",
    });
    const page = await context.newPage();
    const field = await openAlone(page, "pulli-field", "lens=magnify&quietZone=off");
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    const rest = await patches(field, 24, 24);
    await page.touchscreen.tap(box.x + box.width * 0.3, box.y + box.height * 0.3);
    await expect
      .poll(async () => apart(rest, await patches(field, 24, 24)), { timeout: 30_000 })
      .toBeGreaterThan(0.3);
    await context.close();
  });

  test("paused holds the picture where it is", async ({ page }) => {
    const { field } = await open(page, "&paused=true");
    await expect(field).toHaveAttribute("data-paused", "");
    const first = await patches(field, 48, 27);
    await passes(page, 700);
    expect(apart(first, await patches(field, 48, 27))).toBe(0);
  });

  test("shows a still version without WebGL2, and no error", async ({ page }) => {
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
    const seen: number[][][] = [];
    for (const lens of lenses) {
      await openAnimation(page, `${address}?lens=${lens}`);
      const field = onStage(page, "pulli-field");
      await expect(field.locator("[data-fallback]"), lens).toBeVisible();
      await expect(field.locator("canvas"), lens).toHaveCount(0);
      seen.push(await patches(field, 48, 27));
      await expect
        .poll(() => textContrast(field), { message: lens, timeout: 30_000 })
        .toBeGreaterThanOrEqual(4.5);
    }
    expect(apart(seen[0] ?? [], seen[1] ?? [])).toBeGreaterThan(1);
    expect(errors).toEqual([]);
  });
});

test.describe("US-MOT-72 pulli-field: its playground", () => {
  test.use({ viewport: libraryViewport });

  test("shows only the controls each lens uses, and starts it from the preset made for it", async ({
    page,
  }) => {
    await openAnimation(page, address);
    const rail = await showRail(page, "Props");
    const field = onStage(page, "pulli-field");
    for (const lens of ["none", ...lenses] as const) {
      if (lens !== "none") {
        const choice = { name: `${lens.charAt(0).toUpperCase()}${lens.slice(1)}`, exact: true };
        const side = rail.getByRole("radiogroup", { name: "Lens", exact: true });
        if (await side.count()) await side.getByRole("radio", choice).click();
        else {
          await rail.getByRole("combobox", { name: "Lens", exact: true }).click();
          await page.getByRole("option", choice).click();
        }
        await expect(field).toHaveAttribute("data-lens", lens);
      }
      const home = pulliFieldHomes[lens];
      await expect(rail.getByRole("combobox", { name: "Preset" })).toHaveText(
        home.replace(/^./, (first) => first.toUpperCase()).replaceAll("-", " "),
      );
      const shown = () =>
        rail.locator("[data-control]").evaluateAll((list) =>
          list
            .map((one) => one.getAttribute("data-control") ?? "")
            .filter((name) => name !== "preset")
            .sort(),
        );
      await expect.poll(shown, lens).toEqual([...(controlsByLens[lens] ?? [])].sort());
    }
    await expectCode(page, 'preset="stepwell"');
  });
});

test.describe("US-MOT-72 pulli-field: every style and preset keeps its speed", () => {
  test.describe.configure({ mode: "default", retries: 0 });
  test.use({ viewport: { width: 1280, height: 800 }, colorScheme: "dark" });

  const runs = [
    ...Object.entries(styles).map(([name, query]) => ({ name, query, hold: false })),
    { name: "hold", query: "lens=magnify", hold: true },
    ...withLens.map((name) => ({ name: `preset ${name}`, query: `preset=${name}`, hold: false })),
  ];
  for (const { name, query, hold } of runs)
    test(`${name} keeps 50 fps for 5 s with no long task @perf`, async ({ page }) => {
      await openAnimation(page, `${address}?${query}`);
      const field = onStage(page, "pulli-field");
      await drawing(field);
      const box = await field.boundingBox();
      if (!box) throw new Error("no box");
      await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5);
      if (hold) await page.mouse.down();
      const renderer = await field.locator("canvas").evaluate(() => {
        const gl = document.createElement("canvas").getContext("webgl2");
        const info = gl?.getExtension("WEBGL_debug_renderer_info");
        return info ? String(gl?.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "unknown";
      });
      const { fps, longest, size } = await speedOf(page, field);
      if (hold) await page.mouse.up();
      test.info().annotations.push({
        type: "measured",
        description: `${Math.round(fps)} fps, longest task ${Math.round(longest)} ms, ${size}, ${renderer}`,
      });
      expect.soft(fps, `frames a second at ${size}`).toBeGreaterThanOrEqual(50);
      expect.soft(longest, "the longest task, in ms").toBeLessThanOrEqual(50);
    });
});
