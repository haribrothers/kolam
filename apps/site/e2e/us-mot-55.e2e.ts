import { expect, type Frame, type Locator, type Page, test } from "@playwright/test";
import { expectCode, openAnimation, pickPreset, showRail } from "./support/animation-playground";
import {
  flashes,
  groupsOf,
  libraryViewport,
  openTogether,
  perPage,
  setHidden,
} from "./support/library-rules";
import { textContrast } from "./support/quiet";

const address = (item: string) => `/backgrounds/${item}/playground`;
const views = ["landscape", "map"] as const;
const styles = ["terminal", "gradient", "neon", "letters", "calm"] as const;
const presets = {
  "contour-lines": [
    "nilgiri-dawn",
    "tea-slopes",
    "deccan-dusk",
    "ladakh-night",
    "nilgiri-map",
    "river-bed",
  ],
  "glyph-field": [
    "arcade-phosphor",
    "railway-board",
    "marigold-horizon",
    "diya-flame",
    "lunar-eclipse",
    "bazaar-neon",
    "deep-sea",
    "palm-leaf",
    "monsoon-code",
    "night-letters",
    "kolam-spelled",
  ],
} as const;
/** Both views and all five styles, each with the address of its playground. */
const kinds = [
  ...views.map((name) => ({ name, url: `${address("contour-lines")}?view=${name}` })),
  ...styles.map((name) => ({ name, url: `${address("glyph-field")}?style=${name}` })),
];

const fieldIn = (root: Page | Frame) =>
  root
    .getByTestId("playground-stage")
    .locator("[data-slot=contour-lines], [data-slot=glyph-field]");

/** Waits until a background has drawn a frame, or shows its still version. */
const drawing = (field: Locator) =>
  expect
    .poll(
      () =>
        field.evaluate((element) => {
          const canvas = element.querySelector("canvas");
          // A canvas is 300 by 150 until it is given the size of its box, which is when it draws.
          const sized = canvas && !(canvas.width === 300 && canvas.height === 150);
          const ready = sized && canvas.style.display !== "none";
          return Boolean(ready || element.querySelector("[data-fallback]"));
        }),
      { timeout: 60_000 },
    )
    .toBe(true);

const [across, down] = [48, 24];
/** The picture of a background in 48 × 24 patches, as red, green and blue from 0 to 255. */
async function patches(field: Locator): Promise<number[][]> {
  const shot = await field.screenshot({
    animations: "allow",
    scale: "css",
    // The stage counts its frames in a corner of its own.
    style: "[data-testid=frame-rate]{visibility:hidden!important}",
  });
  return field.evaluate(
    async (_, { base64, across, down }) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
      const pen = new OffscreenCanvas(across, down).getContext("2d");
      if (!pen) return [];
      pen.imageSmoothingQuality = "high";
      pen.drawImage(image, 0, 0, across, down);
      const { data } = pen.getImageData(0, 0, across, down);
      return Array.from({ length: across * down }, (__, i) => [...data.slice(i * 4, i * 4 + 3)]);
    },
    { base64: shot.toString("base64"), across, down },
  );
}
/** How far apart two pictures are: the mean difference of their channels. */
const apart = (one: number[][], other: number[][]) =>
  one.reduce(
    (sum, rgb, i) =>
      sum + rgb.reduce((all, value, c) => all + Math.abs(value - (other[i]?.[c] ?? 0)), 0) / 3,
    0,
  ) / Math.max(1, one.length);
const lightness = ([r = 0, g = 0, b = 0]: number[]) => 0.3 * r + 0.6 * g + 0.1 * b;
const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
/** The patches in a part of the picture, its sides given as shares of it. */
const part = (picture: number[][], left: number, top: number, right: number, bottom: number) =>
  picture.filter((_, i) => {
    const [x, y] = [((i % across) + 0.5) / across, (Math.floor(i / across) + 0.5) / down];
    return x >= left && x < right && y >= top && y < bottom;
  });
/** Opens a background by itself, with no text over it. */
async function open(page: Page, item: string, query: string) {
  await openAnimation(page, `${address(item)}?${query}`);
  const field = fieldIn(page);
  await drawing(field);
  await field.evaluate((element) => {
    for (const child of element.children)
      if (!child.matches("[aria-hidden=true]")) (child as HTMLElement).style.opacity = "0";
  });
  return field;
}

test.describe("US-MOT-55 the views of contour lines and the styles of glyph field", () => {
  test.use({ viewport: libraryViewport });

  for (const scheme of ["light", "dark"] as const) {
    test(`are told apart at a glance and never flash (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      const pictures: number[][][] = [];
      for (const group of groupsOf(kinds, perPage)) {
        const opened = await openTogether(page, group);
        for (const { frame } of opened.frames) await drawing(fieldIn(frame));
        expect(await flashes(page, opened, 4_000)).toEqual([]);
        await setHidden(opened, true);
        for (const { frame } of opened.frames) pictures.push(await patches(fieldIn(frame)));
        expect(opened.errors).toEqual([]);
        await page.unroute("**/library-rules");
      }
      for (const [i, one] of pictures.entries())
        for (const [j, other] of pictures.slice(i + 1).entries())
          expect
            .soft(apart(one, other), `${kinds[i]?.name} and ${kinds[i + 1 + j]?.name}`)
            .toBeGreaterThan(5);
    });

    test(`leave the text readable in every preset (${scheme})`, async ({ page }) => {
      test.slow();
      await page.emulateMedia({ colorScheme: scheme });
      const all = Object.entries(presets).flatMap(([item, names]) =>
        names.map((name) => ({ name, url: `${address(item)}?preset=${name}` })),
      );
      for (const group of groupsOf(all, perPage)) {
        const opened = await openTogether(page, group);
        for (const { frame } of opened.frames) await drawing(fieldIn(frame));
        await page.waitForTimeout(1_000);
        await setHidden(opened, true);
        for (const { name, frame } of opened.frames)
          expect.soft(await textContrast(fieldIn(frame)), name).toBeGreaterThanOrEqual(4.5);
        await page.unroute("**/library-rules");
      }
    });
  }

  test("show a still version without WebGL2, and no error", async ({ page }) => {
    for (const group of groupsOf(kinds, perPage)) {
      const opened = await openTogether(page, group, { withoutWebGL: true });
      for (const { name, frame } of opened.frames) {
        const field = fieldIn(frame);
        await expect(field.locator("[data-fallback]"), name).toBeVisible();
        await expect(field.locator("canvas"), name).toHaveCount(0);
      }
      expect(opened.errors).toEqual([]);
      await page.unroute("**/library-rules");
    }
  });

  test("hold one still frame with reduced motion, whatever the pointer does", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const group of groupsOf(kinds, perPage)) {
      const opened = await openTogether(page, group);
      for (const { name, frame } of opened.frames) {
        const field = fieldIn(frame);
        await drawing(field);
        await expect(field, name).toHaveAttribute("data-still", "");
        const before = await patches(field);
        await field.hover({ position: { x: 60, y: 60 } });
        await field.click({ position: { x: 90, y: 60 } });
        expect.soft(apart(before, await patches(field)), name).toBe(0);
      }
      await page.unroute("**/library-rules");
    }
  });
});

test.describe("US-MOT-55 what each one shows", () => {
  test.use({ colorScheme: "dark" });

  test("landscape: hills below an empty sky, in two colours, crowding toward the horizon", async ({
    page,
  }) => {
    const field = await open(page, "contour-lines", "entrance=false&speed=0&glow=0");
    const picture = (await patches(field)).map(lightness);
    const rows = Array.from({ length: down }, (_, row) =>
      mean(picture.slice(row * across, (row + 1) * across)),
    );
    const ground = rows[0] ?? 0;
    const horizon = rows.findIndex((value) => value > ground + 12);
    expect(horizon, "the first row with a hill").toBeGreaterThan(1);
    expect(horizon).toBeLessThan(down / 2);
    // The far hills' lines stand closer together than the near ones'.
    expect(mean(rows.slice(horizon, horizon + 5))).toBeGreaterThan(mean(rows.slice(-5)) + 8);
    // Low lines are in the first colour, a blue, and high ones in the second, an orange.
    const warmth = (from: number, to: number) =>
      mean(part(colours, 0, from, 1, to).map(([r = 0, , b = 0]) => r - b));
    const colours = await patches(field);
    expect(warmth((horizon + 1) / down, (horizon + 4) / down)).toBeGreaterThan(5);
    expect(warmth(0.8, 1)).toBeLessThan(0);
  });

  test("map: its lines draw on, then shift slowly", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    let field = await open(page, "contour-lines", "view=map");
    const whole = mean((await patches(field)).map(lightness));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    field = await open(page, "contour-lines", "view=map");
    await page.waitForTimeout(3_500);
    const drawn = await patches(field);
    expect(mean(drawn.map(lightness))).toBeGreaterThan(whole * 0.7);
    await page.waitForTimeout(1_500);
    const later = apart(drawn, await patches(field));
    expect(later).toBeGreaterThan(0.3);
    expect(later).toBeLessThan(20);
  });

  test("terminal: whole areas bright and others dark, and they drift", async ({ page }) => {
    const field = await open(page, "glyph-field", "entrance=false");
    const first = await patches(field);
    const light = first.map(lightness);
    expect(light.filter((value) => value > 90).length).toBeGreaterThan(light.length * 0.06);
    expect(light.filter((value) => value < 35).length).toBeGreaterThan(light.length * 0.25);
    await page.waitForTimeout(3_000);
    expect(apart(first, await patches(field))).toBeGreaterThan(6);
  });

  test("gradient: one strong glow, white-hot, fading to the ground over about half the box", async ({
    page,
  }) => {
    const light = (
      await patches(await open(page, "glyph-field", "style=gradient&entrance=false"))
    ).map(lightness);
    // A patch holds the dark between its glyphs too.
    expect(Math.max(...light)).toBeGreaterThan(170);
    const lit = light.filter((value) => value > 60).length / light.length;
    expect(lit).toBeGreaterThan(0.3);
    expect(lit).toBeLessThan(0.85);
    expect(Math.min(...light)).toBeLessThan(30);
  });

  test("neon: many colours all over a dark box", async ({ page }) => {
    const picture = await patches(
      await open(page, "glyph-field", "style=neon&speed=0&entrance=false"),
    );
    for (const [left, top] of [
      [0, 0],
      [0.5, 0],
      [0, 0.5],
      [0.5, 0.5],
    ] as const) {
      const quarter = part(picture, left, top, left + 0.5, top + 0.5);
      const strongest = (channel: number) =>
        quarter.filter((rgb) => {
          const own = rgb[channel] ?? 0;
          // A patch is mostly the dark around its glyphs, so their colour in it is faint.
          return own > 28 && rgb.every((value, c) => c === channel || own > value + 5);
        }).length;
      const colours = [0, 1, 2].filter((channel) => strongest(channel) > 0).length;
      expect.soft(colours, `the quarter at ${left}, ${top}`).toBeGreaterThanOrEqual(2);
    }
    expect(mean(picture.map(lightness))).toBeLessThan(90);
  });

  test("letters: even rows over the whole box, each changing in its own time", async ({ page }) => {
    const field = await open(
      page,
      "glyph-field",
      "style=letters&restOpacity=1&flow=0&changeRate=0.15&entrance=false",
    );
    const first = await patches(field);
    for (const [x, y] of [0, 0.25, 0.5, 0.75].flatMap((x) => [0, 0.5].map((y) => [x, y] as const)))
      expect
        .soft(mean(part(first, x, y, x + 0.25, y + 0.5).map(lightness)), `${x}, ${y}`)
        .toBeGreaterThan(24);
    await page.waitForTimeout(400);
    const soon = apart(first, await patches(field));
    await page.waitForTimeout(3_000);
    expect(apart(first, await patches(field))).toBeGreaterThan(soon);
  });

  test("calm: one quiet grey, unchanged by the colours of the other styles", async ({ page }) => {
    const picture = await patches(await open(page, "glyph-field", "style=calm"));
    expect(Math.max(...picture.map(lightness))).toBeLessThan(90);
    for (const rgb of picture) expect(Math.max(...rgb) - Math.min(...rgb)).toBeLessThan(14);
  });
});

test.describe("US-MOT-55 the pointer and a click", () => {
  test.use({ colorScheme: "dark" });

  for (const { name } of kinds) {
    test(`${name} answers where they are, and eases back`, async ({ page }) => {
      const contour = (views as readonly string[]).includes(name);
      const field = await open(
        page,
        contour ? "contour-lines" : "glyph-field",
        `${contour ? "view" : "style"}=${name}&speed=0&entrance=false&lean=0`,
      );
      const box = await field.boundingBox();
      if (!box) throw new Error("no box");
      await page.waitForTimeout(500);
      const rest = await patches(field);
      const own = apart(rest, await patches(field));
      const [x, y] = [0.25, 0.6];
      await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * y);
      await page.mouse.move(box.x + box.width * x, box.y + box.height * y, { steps: 8 });
      await page.waitForTimeout(700);
      const touched = await patches(field);
      const near = apart(part(rest, 0, 0.3, 0.5, 0.9), part(touched, 0, 0.3, 0.5, 0.9));
      const far = apart(part(rest, 0.75, 0, 1, 1), part(touched, 0.75, 0, 1, 1));
      expect(near, "near the pointer").toBeGreaterThan(own + 0.3);
      expect(near, "near the pointer and far from it").toBeGreaterThan(far * 1.5);
      await page.mouse.down();
      await page.mouse.up();
      await page.waitForTimeout(350);
      expect(apart(touched, await patches(field)), "a click").toBeGreaterThan(own + 0.3);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height + 200);
      await expect
        .poll(async () => apart(rest, await patches(field)), { timeout: 20_000 })
        .toBeLessThan(Math.max(near / 2, own + 0.3));
    });
  }

  test("a tap does it on a touch screen", async ({ browser }) => {
    const context = await browser.newContext({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 844 },
      colorScheme: "dark",
    });
    const page = await context.newPage();
    for (const [item, query] of [
      ["contour-lines", "view=map"],
      ["glyph-field", "style=letters"],
    ] as const) {
      const field = await open(page, item, `${query}&speed=0&entrance=false`);
      await page.waitForTimeout(500);
      const rest = await patches(field);
      const own = apart(rest, await patches(field));
      const box = await field.boundingBox();
      if (!box) throw new Error("no box");
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * 0.3);
      await page.waitForTimeout(400);
      expect(apart(rest, await patches(field)), item).toBeGreaterThan(own + 0.3);
    }
    await context.close();
  });
});

test.describe("US-MOT-55 the word", () => {
  test.use({ colorScheme: "dark" });

  test("gathers in the accent colour, scatters again, and is hidden from screen readers", async ({
    page,
  }) => {
    const field = await open(page, "glyph-field", "style=calm&text=kolam");
    const orange = async () =>
      part(await patches(field), 0.2, 0.65, 0.8, 0.95).filter(([r = 0, , b = 0]) => r > b + 25)
        .length;
    await expect.poll(orange, { timeout: 15_000 }).toBeGreaterThan(40);
    await expect.poll(orange, { timeout: 15_000 }).toBeLessThan(5);
    await expect(field.locator("canvas").locator("xpath=..")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  test("is spelled in the still frame, and waves, tilts and splits", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const seen: number[][][] = [];
    for (const more of ["", "&textWave=1", "&textFringe=1", "&textPlace=top"])
      seen.push(await patches(await open(page, "glyph-field", `style=calm&text=kolam${more}`)));
    const [plain = [], ...others] = seen;
    for (const other of others) expect.soft(apart(plain, other)).toBeGreaterThan(0.3);
  });
});

test.describe("US-MOT-55 the playgrounds", () => {
  test("show only the controls the style uses, under headings", async ({ page }) => {
    await openAnimation(page, address("glyph-field"));
    const rail = await showRail(page, "Props");
    const has = (prop: string, count: 0 | 1) =>
      expect(rail.locator(`[data-control="${prop}"]`), prop).toHaveCount(count);
    await has("roundScreen", 1);
    await has("sway", 0);
    expect(await rail.getByRole("heading", { level: 3 }).count()).toBeGreaterThan(4);
    await rail.getByRole("combobox", { name: "Style", exact: true }).click();
    await page.getByRole("option", { name: "Neon" }).click();
    await expect(fieldIn(page)).toHaveAttribute("data-glyphs", "neon");
    await expect(rail.getByRole("combobox", { name: "Preset" })).toHaveText("Bazaar neon");
    await has("roundScreen", 0);
    await has("sway", 1);
    await expectCode(page, '<GlyphField preset="bazaar-neon">');

    await openAnimation(page, `${address("contour-lines")}?view=map`);
    const other = await showRail(page, "Props");
    await expect(other.locator('[data-control="elevation"]')).toHaveCount(0);
    await expect(other.locator('[data-control="lines"]')).toHaveCount(1);
  });

  for (const item of ["contour-lines", "glyph-field"] as const) {
    test(`${item}: each preset changes the whole look`, async ({ page }) => {
      test.slow();
      await openAnimation(page, address(item));
      const seen: [string, number[][]][] = [];
      for (const name of presets[item]) {
        await pickPreset(page, `${name.charAt(0).toUpperCase()}${name.slice(1).replace("-", " ")}`);
        await drawing(fieldIn(page));
        // Past the entrance, and until the word is there.
        await page.waitForTimeout(3_500);
        const picture = await patches(fieldIn(page));
        for (const [other, one] of seen)
          expect.soft(apart(picture, one), `${name} and ${other}`).toBeGreaterThan(1.5);
        seen.push([name, picture]);
      }
    });
  }
});

// The speed rule for every item measures the default only, so each view and style is measured here
// too: 50 fps for five seconds and no long task, on a processor slowed four times.
test.describe("US-MOT-55 every view and style keeps its speed", () => {
  test.describe.configure({ mode: "default" });
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const { name, url } of [
    ...kinds,
    { name: "the word", url: `${address("glyph-field")}?text=kolam` },
  ]) {
    test(`${name} keeps 50 fps for 5 s with no long task @perf`, async ({ page }) => {
      await openAnimation(page, url);
      const field = fieldIn(page);
      await drawing(field);
      const session = await page.context().newCDPSession(page);
      await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      const { fps, longest } = await field.evaluate(async () => {
        let longest = 0;
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) longest = Math.max(longest, entry.duration);
        });
        observer.observe({ type: "longtask" });
        const frame = () => new Promise<number>((done) => requestAnimationFrame(done));
        const start = await frame();
        let now = start;
        let frames = 0;
        while (now - start < 5_000) {
          now = await frame();
          frames++;
        }
        observer.disconnect();
        return { fps: (frames * 1000) / (now - start), longest };
      });
      const size = await field
        .locator("canvas")
        .evaluate((canvas: HTMLCanvasElement) => `${canvas.width} by ${canvas.height}`);
      test.info().annotations.push({ type: "measured", description: `${fps} fps, ${size}` });
      expect.soft(fps, `frames a second at ${size}`).toBeGreaterThanOrEqual(50);
      expect.soft(longest, "the longest task, in ms").toBeLessThanOrEqual(50);
    });
  }
});
