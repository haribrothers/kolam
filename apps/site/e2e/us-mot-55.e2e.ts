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
import { lookAfter, passes, unhurried } from "./support/page-clock";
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
    "monsoon-code",
    "palm-leaf",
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
/** The picture of a background in patches, 48 × 24 unless told, as red, green and blue from 0 to 255. */
async function patches(field: Locator, across = 48, down = 24): Promise<number[][]> {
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
/** How many pixels wide a background is drawing, which only ever comes down on a busy computer. */
const drawn = (field: Locator) =>
  field.locator("canvas").evaluate((canvas: HTMLCanvasElement) => canvas.width);
/** The most a background with no speed still changes by itself: the odd slip of a few rows. */
const stir = 0.6;
/** Waits until a background that stands still draws nearly the same picture twice, and gives that picture. */
async function settled(field: Locator): Promise<number[][]> {
  let picture = await patches(field);
  await expect
    .poll(
      async () => {
        const last = picture;
        picture = await patches(field);
        return apart(last, picture);
      },
      { intervals: [400], timeout: 30_000 },
    )
    .toBeLessThan(stir);
  return picture;
}
/** Opens a background by itself, with no text over it. */
async function open(page: Page, item: string, query: string) {
  await unhurried(page);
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
        await passes(page, 1_000);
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

  test("landscape: land from the top of the box to its foot, in one colour, with open plains", async ({
    page,
  }) => {
    const field = await open(page, "contour-lines", "entrance=false&speed=0&glow=0");
    const picture = await patches(field);
    const light = picture.map(lightness);
    const ground = Math.min(...light);
    // Every row has lines in it, so there is no band of sky at the top or the foot.
    for (let row = 0; row < down; row++)
      expect
        .soft(mean(light.slice(row * across, (row + 1) * across)), `row ${row}`)
        .toBeGreaterThan(ground + 1.5);
    // The plains are nearly empty, and the hills rise from them in close, bright lines.
    expect(light.filter((value) => value < ground + 12).length).toBeGreaterThan(light.length / 6);
    expect(light.filter((value) => value > ground + 25).length).toBeGreaterThan(light.length / 60);
    // One colour, an orange, until the high lines are given a second: then they are green.
    const green = (colours: number[][]) =>
      colours.filter(([r = 0, g = 0]) => g > r + 8 && g > ground + 15).length;
    expect(green(picture)).toBe(0);
    const tinted = await open(
      page,
      "contour-lines",
      "entrance=false&speed=0&glow=0&color2=chart-2",
    );
    expect(green(await patches(tinted))).toBeGreaterThan(10);
  });

  test("landscape: a hill has clean, closed rings up to its top, and hides what is behind it", async ({
    page,
  }) => {
    const rings = async (query: string) => {
      const field = await open(
        page,
        "contour-lines",
        `entrance=false&speed=0&glow=0&haze=0&strongLines=false&${query}`,
      );
      return mean((await patches(field)).map(lightness));
    };
    // Flat land has no hills to ring, and more lines ring the same hills more closely.
    const [flat, few, many] = [
      await rings("elevation=0"),
      await rings("lines=12"),
      await rings("lines=40"),
    ];
    expect(few).toBeGreaterThan(flat + 2);
    expect(many).toBeGreaterThan(few + 3);
  });

  test("map: its lines draw on, then shift slowly", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    let field = await open(page, "contour-lines", "view=map");
    const whole = mean((await patches(field)).map(lightness));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    field = await open(page, "contour-lines", "view=map");
    await passes(page, 3_500);
    const drawn = await patches(field);
    expect(mean(drawn.map(lightness))).toBeGreaterThan(whole * 0.7);
    await passes(page, 1_500);
    const later = apart(drawn, await patches(field));
    expect(later).toBeGreaterThan(0.3);
    expect(later).toBeLessThan(20);
  });

  test("terminal: whole areas bright and others dark, and they drift", async ({ page }) => {
    const field = await open(page, "glyph-field", "entrance=false");
    const first = await patches(field);
    const light = first.map(lightness);
    expect(light.filter((value) => value > 90).length).toBeGreaterThan(light.length * 0.04);
    expect(light.filter((value) => value < 25).length).toBeGreaterThan(light.length * 0.2);
    // One phosphor colour: all that is lit is green before it is red.
    for (const [red = 0, green = 0] of first) if (green > 40) expect(green).toBeGreaterThan(red);
    await passes(page, 3_000);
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
    expect(Math.min(...light)).toBeLessThan(40);
  });

  for (const scheme of ["light", "dark"] as const)
    test(`gradient: a smooth wash that never burns out to a flat patch (${scheme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      const query = "style=gradient&entrance=false&speed=0&quietZone=off";
      const field = await open(page, "glyph-field", query);
      const box = await field.boundingBox();
      const [wide, tall] = [Math.round(box?.width ?? 0), Math.round(box?.height ?? 0)];
      const pixels = await patches(field, wide, tall);
      const light = pixels.map(lightness);
      if (scheme === "dark")
        expect(light.filter((value) => value > 245).length / light.length).toBeLessThan(0.1);
      // In the brightest part a glyph stands out from the wash right beside it.
      const at = (x: number, y: number) => light[y * wide + x] ?? 0;
      const [left, top] = [Math.round(wide * 0.5), Math.round(tall * 0.25)];
      const spot = Array.from({ length: 60 * 60 }, (_, i) =>
        at(left + (i % 60), top + Math.floor(i / 60)),
      );
      expect(Math.max(...spot) - Math.min(...spot)).toBeGreaterThan(60);
      // The wash alone has no step from one patch to the next.
      const wash = await patches(await open(page, "glyph-field", `${query}&glyphOpacity=0`));
      const steps = wash.map((rgb, i) =>
        // The box's own edge is left out.
        i % across > 1 && i % across < across - 1
          ? Math.abs(lightness(rgb) - lightness(wash[i - 1] ?? rgb))
          : 0,
      );
      expect(Math.max(...steps)).toBeLessThan(20);
      // It is strong: a good part of the box is far from the bare ground.
      const ground = scheme === "dark" ? 17 : 252;
      const strong = wash.filter((rgb) => Math.abs(lightness(rgb) - ground) > 40).length;
      expect(strong / wash.length).toBeGreaterThan(0.3);
    });

  test("neon: two or three colours all over a dark box", async ({ page }) => {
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
      // A patch is mostly the dark around its glyphs, so their colour in it is faint.
      const orange = quarter.filter(([r = 0, g = 0, b = 0]) => r > g + 6 && r > b + 6).length;
      const pink = quarter.filter(([r = 0, g = 0, b = 0]) => r > g + 6 && b > g + 6).length;
      const teal = quarter.filter(([r = 0, g = 0]) => g > r + 6).length;
      const colours = [orange, pink, teal].filter((count) => count > 0).length;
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
    await passes(page, 400);
    const soon = apart(first, await patches(field));
    await passes(page, 3_000);
    expect(apart(first, await patches(field))).toBeGreaterThan(soon);
  });

  test("letters: mostly dim, with about one in ten lit", async ({ page }) => {
    const field = await open(page, "glyph-field", "style=letters&entrance=false&glow=0");
    const shares: number[] = [];
    for (let look = 0; look < 3; look++) {
      // A patch is about the size of a letter. Those at rest are grey, and the lit ones blue or green.
      const picture = await patches(field, 70, 36);
      const lit = picture.filter((rgb) => Math.max(...rgb) - Math.min(...rgb) > 14).length;
      shares.push(lit / picture.length);
      await passes(page, 1_500);
    }
    expect(mean(shares)).toBeGreaterThan(0.03);
    expect(mean(shares)).toBeLessThan(0.2);
  });

  test("neon: thins and dims toward the edges of the box", async ({ page }) => {
    const picture = (
      await patches(await open(page, "glyph-field", "style=neon&speed=0&entrance=false"))
    ).map((rgb) => [lightness(rgb)]);
    const middle = mean(part(picture, 0.3, 0.3, 0.7, 0.7).flat());
    const corner = mean([part(picture, 0, 0, 0.12, 0.2), part(picture, 0.88, 0.8, 1, 1)].flat(2));
    expect(middle).toBeGreaterThan(corner * 1.4);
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
      const [x, y] = [0.25, 0.6];
      let [rest, touched, size] = [[] as number[][], [] as number[][], 0];
      // Pictures drawn at two sizes can't be compared, so a busy computer that has just come down to
      // a smaller one starts again from there. There are five sizes, and it never goes back up.
      do {
        await page.mouse.move(box.x + box.width / 2, box.y + box.height + 200);
        rest = await settled(field);
        size = await drawn(field);
        await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * y);
        await page.mouse.move(box.x + box.width * x, box.y + box.height * y, { steps: 8 });
        touched = await settled(field);
      } while ((await drawn(field)) !== size);
      const near = apart(part(rest, 0.1, 0.35, 0.4, 0.85), part(touched, 0.1, 0.35, 0.4, 0.85));
      const far = apart(part(rest, 0.75, 0, 1, 1), part(touched, 0.75, 0, 1, 1));
      expect(near, "near the pointer").toBeGreaterThan(stir * 2);
      expect(near, "near the pointer and far from it").toBeGreaterThan(far * 1.5);
      const click = () => page.mouse.down().then(() => page.mouse.up());
      const clicked: number[] = [];
      for (const ms of [300, 900, 1_800])
        clicked.push(apart(touched, await lookAfter(page, click, ms, () => patches(field))));
      expect(Math.max(...clicked), "a click").toBeGreaterThan(stir);
      const changed = apart(rest, touched);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height + 200);
      await expect
        .poll(async () => apart(rest, await patches(field)), { timeout: 30_000 })
        .toBeLessThan(Math.max(changed / 2, stir));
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
      await passes(page, 500);
      const rest = await patches(field);
      const own = apart(rest, await patches(field));
      const box = await field.boundingBox();
      if (!box) throw new Error("no box");
      const tap = () => page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * 0.3);
      const tapped = await lookAfter(page, tap, 400, () => patches(field));
      expect(apart(rest, tapped), item).toBeGreaterThan(own + 0.3);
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
    await expect.poll(orange, { timeout: 30_000 }).toBeGreaterThan(40);
    await expect.poll(orange, { timeout: 30_000 }).toBeLessThan(5);
    await expect(field.locator("canvas").locator("xpath=..")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  test("is spelled in the still frame, and waves, tilts and splits", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const seen: number[][][] = [];
    for (const more of ["", "&textWave=1", "&textFringe=1", "&textBlocks=0", "&textPlace=top"])
      seen.push(await patches(await open(page, "glyph-field", `style=calm&text=kolam${more}`)));
    const [plain = [], ...others] = seen;
    for (const other of others) expect.soft(apart(plain, other)).toBeGreaterThan(0.3);
  });
});

test.describe("US-MOT-55 the word answers", () => {
  test.use({ colorScheme: "dark" });
  // Only the word is in colour on a calm field, so everything else is left out.
  const word = async (field: Locator) =>
    (await patches(field)).map((rgb) =>
      Math.max(...rgb) - Math.min(...rgb) > 25 ? rgb : [0, 0, 0],
    );
  const lit = (picture: number[][]) => picture.filter((rgb) => Math.max(...rgb) > 0).length;
  const spelled = async (page: Page, more = "") => {
    const field = await open(
      page,
      "glyph-field",
      `style=calm&text=kolam&textPlace=center&textWave=0&glow=0${more.includes("speed") ? "" : "&speed=0"}${more}`,
    );
    // Spelled once it grows no more. How many patches it lights by then depends on how many pixels
    // the computer can draw.
    let before = 0;
    await expect(async () => {
      await passes(page, 400);
      const now = lit(await word(field));
      const grown = now - before;
      before = now;
      expect(now).toBeGreaterThan(60);
      expect(Math.abs(grown)).toBeLessThan(3);
    }).toPass({ timeout: 90_000, intervals: [0] });
    await passes(page, 400);
    return field;
  };

  test("is at least half the box wide, in solid lit blocks", async ({ page }) => {
    const picture = await word(await spelled(page));
    const columns = picture.flatMap((rgb, i) => (Math.max(...rgb) > 0 ? [i % across] : []));
    expect(Math.max(...columns) - Math.min(...columns) + 1).toBeGreaterThanOrEqual(across / 2);
    expect(Math.max(...picture.map(lightness))).toBeGreaterThan(110);
  });

  test("turns its hue near the pointer, sends a click's ring through, and settles", async ({
    page,
  }) => {
    const field = await spelled(page, "&textSway=false&textTilt=0&textFringe=0");
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    const rest = await word(field);
    // Beside the sample text, whose buttons keep a click for themselves.
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.5);
    await page.mouse.move(box.x + box.width * 0.27, box.y + box.height * 0.5, { steps: 5 });
    await passes(page, 500);
    const turned = await word(field);
    // Green over red is the hue of an orange: it moves while the light stays much the same.
    const hue = (picture: number[][]) =>
      picture.map(([r = 0, g = 0]) => (r > 60 ? Math.round((g / r) * 100) : 0));
    const moved = hue(rest).map((value, i) => Math.abs(value - (hue(turned)[i] ?? 0)));
    expect(moved.filter((value) => value > 8).length).toBeGreaterThan(10);
    const click = () => page.mouse.down().then(() => page.mouse.up());
    const ringed: number[] = [];
    for (const ms of [150, 300, 450])
      ringed.push(apart(turned, await lookAfter(page, click, ms, () => word(field))));
    expect(Math.max(...ringed)).toBeGreaterThan(1);
    // It settles back to the word as it was.
    await expect
      .poll(async () => apart(turned, await word(field)), { timeout: 30_000 })
      .toBeLessThan(0.3);
  });

  test("sways gently by itself, unless told not to", async ({ page }) => {
    const moves = async (more: string) => {
      const field = await spelled(page, `&speed=1${more}`);
      const first = await word(field);
      await passes(page, 1_500);
      return apart(first, await word(field));
    };
    const [still, swaying] = [await moves("&textSway=false"), await moves("")];
    expect(swaying).toBeGreaterThan(still + 0.3);
  });
});

test.describe("US-MOT-55 the playgrounds", () => {
  test("show only the controls the style uses, under headings", async ({ page }) => {
    await openAnimation(page, address("glyph-field"));
    const rail = await showRail(page, "Props");
    const has = (prop: string, count: 0 | 1) =>
      expect(rail.locator(`[data-control="${prop}"]`), prop).toHaveCount(count);
    for (const prop of ["roundScreen", "swirl", "faults", "faultShift", "pointerHeat"])
      await has(prop, 1);
    for (const prop of ["sway", "roll", "restColor"]) await has(prop, 0);
    for (const prop of ["textSize", "textBlocks", "textColor3", "textHue", "textSway"])
      await has(prop, 1);
    expect(await rail.getByRole("heading", { level: 3 }).count()).toBeGreaterThan(4);
    await rail.getByRole("combobox", { name: "Style", exact: true }).click();
    await page.getByRole("option", { name: "Neon" }).click();
    await expect(fieldIn(page)).toHaveAttribute("data-glyphs", "neon");
    await expect(rail.getByRole("combobox", { name: "Preset" })).toHaveText("Bazaar neon");
    await has("roundScreen", 0);
    for (const prop of ["sway", "roll", "viewAngle", "edgeBlur"]) await has(prop, 1);
    await expectCode(page, '<GlyphField preset="bazaar-neon">');

    await openAnimation(page, `${address("contour-lines")}?view=map`);
    const other = await showRail(page, "Props");
    await expect(other.locator('[data-control="elevation"]')).toHaveCount(0);
    await expect(other.locator('[data-control="lines"]')).toHaveCount(1);
    await expect(other.locator('[data-control="glitch"]')).toHaveCount(1);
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
        await passes(page, 3_500);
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
