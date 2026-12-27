import { expect, test } from "@playwright/test";
import { controls } from "../../../packages/ui/src/spectrum/controls";
import { controlsByStyle } from "../../../packages/ui/src/spectrum/looks";
import { spectrumHomes, spectrumPresets } from "../../../packages/ui/src/spectrum/presets";
import { lookAfter } from "./support/page-clock";
import { apart, lightness, patches, settled } from "./support/patches";
import { openAlone, testShaderStyles } from "./support/shader-styles";

testShaderStyles({
  story: "US-MOT-54",
  item: "spectrum",
  component: "Spectrum",
  mark: "data-light",
  homes: spectrumHomes,
  presets: spectrumPresets,
  controls,
  controlsByStyle,
  onlyWith: { prop: "print", value: "glyphs", controls: ["printSize"] },
  unseen: ["catchUp", "tileTilt", "lean", "holdToGather"],
});

const [across, down] = [24, 12];
/** The patches in a part of the picture, its sides given as shares of it. */
const part = <T>(all: T[], left: number, top: number, right: number, bottom: number) =>
  all.filter((_, i) => {
    const [x, y] = [((i % across) + 0.5) / across, (Math.floor(i / across) + 0.5) / down];
    return x >= left && x < right && y >= top && y < bottom;
  });
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const share = (values: number[], is: (value: number) => boolean) =>
  values.filter(is).length / values.length;
/** Which of six colours a patch is nearest to round the wheel, or nothing when it is grey or dark. */
const hue = ([r = 0, g = 0, b = 0]: number[]) => {
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (most < 45 || most - least < 25) return undefined;
  const [one, two, start] = most === r ? [g, b, 0] : most === g ? [b, r, 2] : [r, g, 4];
  return (Math.round(start + (one - two) / (most - least)) + 6) % 6;
};
const hues = (picture: number[][]) => new Set(picture.flatMap((rgb) => hue(rgb) ?? []));
const still = "entrance=false&speed=0&quietZone=off&grain=0";
const dark = (value: number) => value < 28;

test.describe("US-MOT-54 spectrum: what each style shows", () => {
  test.use({ colorScheme: "dark" });

  test("pyramid: four colours rise from a white-hot base to a dim tip, with the corners empty", async ({
    page,
  }) => {
    const picture = await patches(await openAlone(page, "spectrum", still));
    const light = lightness(picture);
    const rows = Array.from({ length: down }, (_, row) =>
      mean(part(light, 0, row / down, 1, (row + 1) / down)),
    );
    // The bar of light lies about a fifth of the way up and is white in its middle.
    const bar = rows.indexOf(Math.max(...rows));
    expect(bar).toBeGreaterThanOrEqual(8);
    expect(bar).toBeLessThanOrEqual(9);
    expect(Math.min(...(picture[bar * across + across / 2] ?? [0]))).toBeGreaterThan(200);
    expect(hues(picture).size).toBeGreaterThanOrEqual(3);
    for (const corner of [part(light, 0, 0, 0.2, 0.25), part(light, 0.8, 0, 1, 0.25)])
      expect(Math.max(...corner)).toBeLessThan(32);
    // Its glow fades below it too, rather than ending at a line.
    // On a slow computer the canvas is small, and its glow reaches a little further down.
    expect(rows[10] ?? 0).toBeLessThan((rows[bar] ?? 0) * 0.8);
    expect(rows[11] ?? 0).toBeLessThan((rows[bar] ?? 0) * 0.4);
    expect(rows[11] ?? 0).toBeLessThan(rows[10] ?? 0);
    // Dimmer toward the tip, and narrower.
    const middle = (top: number) => mean(part(light, 0.4, top, 0.6, top + 0.17));
    expect(middle(0.25)).toBeLessThan(middle(0.5));
    const wide = (row: number) =>
      share(part(light, 0, row / down, 1, (row + 1) / down), (value) => value > 40);
    expect(wide(3)).toBeLessThan(wide(7));
  });

  test("pyramid: the box cuts its sides, which run straight to a tip near the top", async ({
    page,
  }) => {
    const light = lightness(await patches(await openAlone(page, "spectrum", still), 192, 96));
    const row = (y: number) => light.slice(y * 192, (y + 1) * 192);
    const ground = Math.min(...light);
    /** Where its light starts from the left, on a row. */
    const side = (y: number) => row(y).findIndex((value) => value > ground + 22);
    expect(side(70)).toBeLessThanOrEqual(1);
    const [high, middle, low] = [side(20), side(28), side(36)];
    expect(high).toBeGreaterThan(middle);
    expect(middle).toBeGreaterThan(low);
    expect(Math.abs(high - middle - (middle - low))).toBeLessThanOrEqual(6);
    // The tip is within a tenth of the top or so, and dim.
    const top = Array.from({ length: 96 }, (_, y) => y).find((y) => side(y) >= 0) ?? 96;
    expect(top).toBeLessThan(17);
    expect(Math.max(...row(8))).toBeLessThan(ground + 40);
  });

  test("pyramid: a darker face lies between two brighter sides", async ({ page }) => {
    const picture = await patches(await openAlone(page, "spectrum", still), 96, 48);
    const light = lightness(picture).slice(26 * 96, 27 * 96);
    const middle = mean(light.slice(44, 52));
    expect(Math.max(...light.slice(0, 40))).toBeGreaterThan(middle * 1.25);
    expect(Math.max(...light.slice(56))).toBeGreaterThan(middle * 1.25);
    // It is warm, and the outer sides are cool.
    const [r = 0, , b = 0] = picture[30 * 96 + 48] ?? [];
    expect(r).toBeGreaterThan(b * 1.5);
    const [left = 0, , blue = 0] = picture[26 * 96 + 4] ?? [];
    expect(blue).toBeGreaterThan(left);
  });

  test("pyramid: nothing in it has an outline", async ({ page }) => {
    const field = await openAlone(page, "spectrum", `${still}&glow=0`);
    const light = lightness(await patches(field, 192, 96));
    // Across a row halfway up, light never jumps from one patch to the next.
    const row = light.slice(48 * 192, 49 * 192);
    const jump = Math.max(...row.slice(1).map((value, i) => Math.abs(value - (row[i] ?? 0))));
    expect(Math.max(...row)).toBeGreaterThan(70);
    expect(jump).toBeLessThan(22);
  });

  test("burst: rays of different widths from a dark middle, with a third of the box dark", async ({
    page,
  }) => {
    const field = await openAlone(page, "spectrum", `style=burst&${still}`);
    const light = lightness(await patches(field, 96, 48));
    expect(share(light, dark)).toBeGreaterThan(0.2);
    expect(share(light, dark)).toBeLessThan(0.55);
    const at = (angle: number, far: number) => {
      const x = Math.round(48 + Math.cos(angle) * far * 48);
      const y = Math.round(24 + Math.sin(angle) * far * 48);
      return light[y * 96 + x] ?? 0;
    };
    const ring = (far: number) =>
      Array.from({ length: 240 }, (_, i) => at((i / 240) * Math.PI * 2, far));
    expect(mean(ring(0.08))).toBeLessThan(30);
    expect(mean(ring(0.45))).toBeGreaterThan(mean(ring(0.15)) * 1.5);
    // How long each lit stretch round the middle is: never an even wheel.
    const lit = ring(0.45).map((value) => value > mean(ring(0.45)) * 0.7);
    const runs = lit
      .map((one) => (one ? "x" : " "))
      .join("")
      .split(/ +/)
      .map((run) => run.length)
      .filter(Boolean);
    expect(runs.length).toBeGreaterThanOrEqual(7);
    expect(Math.max(...runs)).toBeGreaterThan(Math.min(...runs) * 3);
  });

  test("burst: a click sends a wave of light outward", async ({ page }) => {
    const field = await openAlone(page, "spectrum", `style=burst&${still}&followPointer=false`);
    const rest = lightness(await settled(field));
    /** How far from the middle the light it adds lies. */
    const reach = async () => {
      const more = lightness(await patches(field)).map((value, i) => value - (rest[i] ?? 0));
      const all = more.reduce((sum, value) => sum + Math.max(0, value), 0);
      if (all < 300) return -1;
      return (
        more.reduce((sum, value, i) => {
          const [x, y] = [(i % across) - across / 2 + 0.5, Math.floor(i / across) - down / 2 + 0.5];
          return sum + Math.max(0, value) * Math.hypot(x, y);
        }, 0) / all
      );
    };
    const seen = [
      await lookAfter(page, () => field.click({ position: { x: 12, y: 12 } }), 100, reach),
    ];
    for (let i = 0; i < 12; i++) seen.push(await lookAfter(page, async () => {}, 100, reach));
    const [first = 0, ...later] = seen.filter((at) => at > 0);
    expect(Math.max(...later) - first).toBeGreaterThan(1);
  });

  test("mosaic: mirror tiles between dark seams, about half light and half dark", async ({
    page,
  }) => {
    const field = await openAlone(page, "spectrum", `style=mosaic&${still}&glitter=0`);
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    // One tile is sixteen patches, with nearly eight tiles from top to bottom.
    const [wide, high] = [Math.round((box.width / box.height) * 126), 126];
    const light = lightness(await patches(field, wide, high));
    const share_ = share(light, (value) => value > 100);
    expect(share_).toBeGreaterThan(0.25);
    expect(share_).toBeLessThan(0.7);
    expect(share(light, (value) => value > 200)).toBeGreaterThan(0.08);
    // Rows along the seams are darker than the rows through the tiles, all the way down.
    const rows = Array.from({ length: high }, (_, y) =>
      mean(light.slice(y * wide, (y + 1) * wide)),
    );
    const phase = Array.from({ length: 16 }, (_, p) => mean(rows.filter((__, y) => y % 16 === p)));
    expect(Math.min(...phase)).toBeLessThan(Math.max(...phase) * 0.7);
  });

  test("mosaic: the silver has only a hint of pearl until the saturation is raised", async ({
    page,
  }) => {
    const colour = async (query: string) => {
      const picture = await patches(
        await openAlone(page, "spectrum", `style=mosaic&${still}&${query}`),
      );
      return mean(picture.map((rgb) => Math.max(...rgb) - Math.min(...rgb)));
    };
    const pearl = await colour("glitter=0");
    expect(pearl).toBeGreaterThan(1);
    expect(pearl).toBeLessThan(20);
    expect(await colour("saturation=2")).toBeGreaterThan(pearl * 4);
  });

  test("mosaic: tiles near the pointer tilt as far as they are told", async ({ page }) => {
    const seen: number[][][] = [];
    for (const tilt of [0, 2]) {
      const query = `style=mosaic&${still}&glitter=0&tileTilt=${tilt}`;
      const field = await openAlone(page, "spectrum", query);
      const box = await field.boundingBox();
      if (!box) throw new Error("no box");
      await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.5);
      seen.push(await settled(field));
    }
    const [flat = [], tilted = []] = seen;
    const near = apart(part(flat, 0.2, 0.3, 0.4, 0.7), part(tilted, 0.2, 0.3, 0.4, 0.7));
    expect(near).toBeGreaterThan(10);
    expect(apart(part(flat, 0.75, 0, 1, 1), part(tilted, 0.75, 0, 1, 1))).toBeLessThan(near / 5);
  });

  test("shards: the view leans after the pointer, as far as it is told", async ({ page }) => {
    const seen: number[][][] = [];
    for (const lean of [0, 2]) {
      const field = await openAlone(page, "spectrum", `style=shards&${still}&lean=${lean}`);
      const box = await field.boundingBox();
      if (!box) throw new Error("no box");
      await page.mouse.move(box.x + box.width * 0.05, box.y + box.height * 0.05);
      seen.push(await settled(field));
    }
    // Far from the pointer too, as the whole view moves.
    const [first = [], leaning = []] = seen;
    expect(apart(part(first, 0.5, 0, 1, 1), part(leaning, 0.5, 0, 1, 1))).toBeGreaterThan(2);
  });

  test("shards: ribbons cross a box that is mostly empty, and the pointer parts them", async ({
    page,
  }) => {
    const field = await openAlone(page, "spectrum", `style=shards&${still}&lean=0`);
    const before = lightness(await settled(field));
    expect(share(before, dark)).toBeGreaterThan(0.45);
    expect(Math.max(...before)).toBeGreaterThan(90);
    // The front ribbon goes from one side of the box to the other.
    for (const left of [0, 0.25, 0.5, 0.75])
      expect(Math.max(...part(before, left, 0, left + 0.25, 1))).toBeGreaterThan(50);
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    const brightest = before.indexOf(Math.max(...before));
    const [x, y] = [(brightest % across) + 0.5, Math.floor(brightest / across) + 0.5];
    await page.mouse.move(box.x + (x / across) * box.width, box.y + (y / down) * box.height);
    const after = lightness(await settled(field));
    expect(after[brightest]).toBeLessThan((before[brightest] ?? 0) * 0.5);
  });

  test("shards: press and hold gathers them into a swirl that scatters", async ({ page }) => {
    const field = await openAlone(page, "spectrum", `style=shards&${still}&lean=0`);
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    const near = async () => mean(part(lightness(await patches(field)), 0.42, 0.34, 0.58, 0.66));
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await settled(field);
    const open = await near();
    await page.mouse.down();
    await expect.poll(near, { timeout: 30_000 }).toBeGreaterThan(open + 40);
    await page.mouse.up();
    await expect.poll(near, { timeout: 30_000 }).toBeLessThan(open + 12);
  });

  test("refract: one white beam comes in and five colours fan out", async ({ page }) => {
    const field = await openAlone(page, "spectrum", `style=refract&${still}`);
    const picture = await patches(field, 96, 48);
    const light = lightness(picture);
    expect(share(light, dark)).toBeGreaterThan(0.55);
    const column = (x: number) =>
      Array.from({ length: 48 }, (_, y) => picture[y * 96 + x] ?? []).filter(
        (rgb) => Math.max(...rgb) > 60,
      );
    const beam = column(14);
    expect(beam.length).toBeGreaterThanOrEqual(1);
    expect(beam.length).toBeLessThanOrEqual(5);
    for (const rgb of beam) expect(Math.max(...rgb) - Math.min(...rgb)).toBeLessThan(30);
    // The fan widens, and holds at least five colours near the right side.
    expect(column(92).length).toBeGreaterThan(column(74).length);
    const fan = column(88).map(([r = 0, g = 0, b = 0]) =>
      Math.round((Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180) / Math.PI / 24),
    );
    expect(new Set(fan).size).toBeGreaterThanOrEqual(5);
  });

  test("refract: the beam follows the pointer's height", async ({ page }) => {
    const field = await openAlone(page, "spectrum", `style=refract&${still}`);
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    const height = async () => {
      const light = lightness(await settled(field));
      const left = Array.from({ length: down }, (_, y) =>
        mean(part(light, 0, y / down, 0.25, (y + 1) / down)),
      );
      const all = left.map((value) => Math.max(0, value - 18));
      const sum = all.reduce((total, value) => total + value, 0);
      return all.reduce((total, value, y) => total + value * y, 0) / sum;
    };
    await page.mouse.move(box.x + box.width * 0.1, box.y + box.height * 0.15);
    const high = await height();
    await page.mouse.move(box.x + box.width * 0.1, box.y + box.height * 0.85);
    expect(await height()).toBeGreaterThan(high + 0.7);
  });

  test("every style opens into the picture it has without an entrance", async ({ page }) => {
    for (const style of Object.keys(spectrumHomes)) {
      const query = `style=${style}&speed=0&quietZone=off&grain=0`;
      const full = await settled(await openAlone(page, "spectrum", `${query}&entrance=false`));
      const field = await openAlone(page, "spectrum", query);
      await expect
        .poll(async () => apart(full, await patches(field)), { message: style, timeout: 30_000 })
        .toBeLessThan(3);
    }
  });

  test("draws in the theme's colours, and again when the mode or a colour changes", async ({
    page,
  }) => {
    const green = (picture: number[][]) =>
      picture.filter(([r = 0, g = 0, b = 0]) => g > r + 25 && g > b + 25).length;
    const before = await patches(await openAlone(page, "spectrum", still));
    const lime = "&color=%2300ff44&color2=%2300ff44&color3=%2300ff44&color4=%2300ff44";
    const own = await patches(await openAlone(page, "spectrum", `${still}${lime}`));
    expect(green(own)).toBeGreaterThan(green(before) + 40);
    await page.emulateMedia({ colorScheme: "light" });
    const light = await patches(page.locator("[data-slot=spectrum]"));
    expect(mean(lightness(light))).toBeGreaterThan(mean(lightness(own)) + 60);
  });
});
