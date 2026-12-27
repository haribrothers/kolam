import { expect, type Locator, test } from "@playwright/test";
import { controls } from "../../../packages/ui/src/light-corridor/controls";
import { controlsByStyle } from "../../../packages/ui/src/light-corridor/looks";
import {
  lightCorridorHomes,
  lightCorridorPresets,
} from "../../../packages/ui/src/light-corridor/presets";
import { lookAfter, passes } from "./support/page-clock";
import { apart, everyFrame, jumps, lightness, patches, settled } from "./support/patches";
import { openAlone, testShaderStyles } from "./support/shader-styles";

testShaderStyles({
  story: "US-MOT-54",
  item: "light-corridor",
  component: "LightCorridor",
  mark: "data-corridor",
  homes: lightCorridorHomes,
  presets: lightCorridorPresets,
  controls,
  controlsByStyle,
  // How it answers the pointer and a held press, and the colour of a wall it has only when asked.
  // The tests below look at these.
  unseen: ["grain", "wallColor", "steer", "lens", "holdToRush", "rush"],
  sparse: true,
});

const most = (values: number[]) => values.reduce((best, value) => Math.max(best, value), 0);
const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const still = "entrance=false&speed=0&quietZone=off&grain=0";

/** A box's picture close to its own pixels: its light, its size and its colours. */
async function seen(field: Locator, high = 200) {
  const box = await field.boundingBox();
  if (!box) throw new Error("no box");
  const wide = Math.round((box.width / box.height) * high);
  const picture = await patches(field, wide, high);
  const light = lightness(picture);
  const ground = light.reduce((least, value) => Math.min(least, value), 255);
  /** The light, over the ground, of every place that `is` inside, by its shares across and down. */
  const where = (is: (x: number, y: number) => boolean) =>
    light.flatMap((value, i) =>
      is(((i % wide) + 0.5) / wide, (Math.floor(i / wide) + 0.5) / high) ? [value - ground] : [],
    );
  return { box, wide, high, picture, light, ground, where };
}
const share = (values: number[], least: number) =>
  values.filter((value) => value > least).length / Math.max(1, values.length);

test.describe("US-MOT-54 light-corridor: what each style shows", () => {
  test.use({ colorScheme: "dark" });

  test("corridor: fibres run in from every edge to a dark, empty middle", async ({ page }) => {
    const { box, where } = await seen(
      await openAlone(page, "light-corridor", `style=corridor&${still}`),
    );
    const tall = box.width / box.height;
    const middle = where((x, y) => Math.hypot((x - 0.5) * tall, y - 0.5) < 0.1);
    expect(most(middle)).toBeLessThan(24);
    expect(mean(middle)).toBeLessThan(4);
    for (const [name, edge] of [
      ["left", where((x) => x < 0.1)],
      ["right", where((x) => x > 0.9)],
      ["top", where((_, y) => y < 0.1)],
      ["bottom", where((_, y) => y > 0.9)],
    ] as const)
      expect.soft(share(edge, 6), name).toBeGreaterThan(0.06);
    // Thin, dim fibres with a few hot pulses: no wall is filled.
    const all = where(() => true);
    expect(share(all, 60)).toBeLessThan(0.16);
    expect(most(all)).toBeGreaterThan(180);
  });

  test("corridor: its far end leans toward the pointer, and comes back", async ({ page }) => {
    const field = await openAlone(page, "light-corridor", `style=corridor&${still}&sway=0`);
    /** Where the darkest disc on the middle row is, as a share of the width. */
    const end = async () => {
      await settled(field);
      const { box, where } = await seen(field, 100);
      const tall = box.width / box.height;
      const dark = Array.from({ length: 41 }, (_, i) => 0.3 + i * 0.01).map((at) => ({
        at,
        light: mean(where((x, y) => Math.hypot((x - at) * tall, y - 0.5) < 0.11)),
      }));
      const least = Math.min(...dark.map(({ light }) => light));
      return mean(dark.filter(({ light }) => light < least + 0.6).map(({ at }) => at));
    };
    const rest = await end();
    expect(Math.abs(rest - 0.5)).toBeLessThan(0.04);
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.5, { steps: 6 });
    expect(await end()).toBeGreaterThan(rest + 0.05);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 200);
    expect(Math.abs((await end()) - rest)).toBeLessThan(0.02);
  });

  test("corridor: a wall shows only when asked for, in its own colour", async ({ page }) => {
    /** How green the box is as a whole. */
    const green = async (wall: number) => {
      const query = `style=corridor&${still}&wallColor=%2300ff66&wallOpacity=${wall}`;
      const picture = await patches(await openAlone(page, "light-corridor", query));
      return mean(picture.map(([r = 0, g = 0, b = 0]) => g - (r + b) / 2));
    };
    expect(await green(1)).toBeGreaterThan((await green(0)) + 15);
  });

  test("spiral: thin, hot arms on black, round a dark centre", async ({ page }) => {
    const { box, where } = await seen(
      await openAlone(page, "light-corridor", `style=spiral&${still}`),
      400,
    );
    const all = where(() => true);
    // The lines cover less than a sixth of the box, with nothing filled between them.
    expect(share(all, 40)).toBeLessThan(1 / 6);
    expect(share(all, 40)).toBeGreaterThan(0.02);
    expect(most(all)).toBeGreaterThan(200);
    const tall = box.width / box.height;
    expect(mean(where((x, y) => Math.hypot((x - 0.5) * tall, y - 0.5) < 0.02))).toBeLessThan(12);
    // They reach every quarter of the box.
    for (const [right, low] of [
      [false, false],
      [true, false],
      [false, true],
      [true, true],
    ])
      expect(
        share(
          where((x, y) => x > 0.5 === right && y > 0.5 === low),
          40,
        ),
      ).toBeGreaterThan(0.01);
  });

  test("fall: streaks fall straight in the upper half and lie over at the sides below, spread evenly on the dark", async ({
    page,
  }) => {
    const { light, wide, high, where } = await seen(
      await openAlone(page, "light-corridor", `style=fall&${still}&skyGlow=0&headGlow=0`),
      400,
    );
    /** How upright the lines in a part of the box are: 1 upright, 0 flat. */
    const upright = (is: (x: number, y: number) => boolean) => {
      let [across, down] = [0, 0];
      for (let y = 0; y < high - 1; y++)
        for (let x = 0; x < wide - 1; x++) {
          if (!is((x + 0.5) / wide, (y + 0.5) / high)) continue;
          const at = light[y * wide + x] ?? 0;
          across += ((light[y * wide + x + 1] ?? 0) - at) ** 2;
          down += ((light[(y + 1) * wide + x] ?? 0) - at) ** 2;
        }
      return across / (across + down);
    };
    expect(upright((_, y) => y < 0.38)).toBeGreaterThan(0.85);
    expect(upright((x, y) => y > 0.6 && (x < 0.2 || x > 0.8))).toBeLessThan(0.6);
    for (let column = 0; column < 6; column++)
      for (let row = 0; row < 3; row++)
        expect
          .soft(
            share(
              where((x, y) => Math.floor(x * 6) === column && Math.floor(y * 3) === row),
              12,
            ),
            `column ${column}, row ${row}`,
          )
          .toBeGreaterThan(0.002);
    expect(
      share(
        where(() => true),
        30,
      ),
    ).toBeLessThan(0.15);
  });

  test("fall: long tails, with a nearly white end and colour above it", async ({ page }) => {
    const query = `style=fall&${still}&skyGlow=0&twinkle=0`;
    const { picture, wide, high } = await seen(await openAlone(page, "light-corridor", query), 600);
    const at = (x: number, y: number) => picture[y * wide + x] ?? [0, 0, 0];
    const top = (x: number, y: number) => Math.max(...at(x, y));
    /** How long the lit run up from each white point is, in the straight part, as a share. */
    const tails: number[] = [];
    let coloured = 0;
    for (let x = 1; x < wide - 1; x++)
      for (let y = Math.round(high * 0.2); y < high * 0.4; y++) {
        const white = Math.min(...at(x, y)) > 190;
        if (!white || Math.min(...at(x, y + 5)) > 60) continue;
        let up = y;
        while (up > 0 && Math.max(top(x - 1, up), top(x, up), top(x + 1, up)) > 34) up--;
        tails.push((y - up) / high);
        const [r = 0, g = 0, b = 0] = at(x, Math.round(y - (y - up) * 0.6));
        if (Math.max(r, g, b) - Math.min(r, g, b) > 20) coloured++;
        y += 8;
      }
    expect(tails.length).toBeGreaterThan(12);
    const middle = tails.sort((a, b) => a - b)[Math.floor(tails.length / 2)] ?? 0;
    expect(middle).toBeGreaterThan(0.07);
    expect(middle).toBeLessThan(0.24);
    expect(coloured / tails.length).toBeGreaterThan(0.6);
  });

  test("fall: the box is filled to its foot within the first second", async ({ page }) => {
    const field = await openAlone(page, "light-corridor", "style=fall&quietZone=off&grain=0");
    await passes(page, 1_000);
    const { where } = await seen(field);
    expect(
      share(
        where((_, y) => y > 0.75),
        40,
      ),
    ).toBeGreaterThan(0.02);
  });

  test("fall: streaks part round the pointer and light up beside it, and a click's ring does too", async ({
    page,
  }) => {
    const field = await openAlone(page, "light-corridor", `style=fall&${still}&skyGlow=0`);
    await settled(field);
    const { box, where: calm } = await seen(field);
    const tall = box.width / box.height;
    const ring = (from: number, to: number) => (x: number, y: number) => {
      const off = Math.hypot((x - 0.5) * tall, y - 0.6);
      return off >= from && off < to;
    };
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.6, { steps: 4 });
    await settled(field);
    const { where: touched } = await seen(field);
    expect(mean(touched(ring(0, 0.07)))).toBeLessThan(mean(calm(ring(0, 0.07))));
    expect(mean(touched(ring(0.1, 0.24)))).toBeGreaterThan(mean(calm(ring(0.1, 0.24))) * 1.2);
    // Far from it nothing changes.
    expect(Math.abs(mean(touched(ring(0.6, 2))) - mean(calm(ring(0.6, 2))))).toBeLessThan(1);
    const outer = ring(0.3, 0.6);
    const rest = mean(touched(outer));
    const click = () => page.mouse.down().then(() => page.mouse.up());
    const ringed: number[] = [];
    for (const ms of [150, 300, 450, 600, 800])
      ringed.push(mean((await lookAfter(page, click, ms, () => seen(field, 100))).where(outer)));
    expect(Math.max(...ringed)).toBeGreaterThan(rest * 1.15);
  });

  test("road: two colours of traffic under an empty sky, up to a horizon a third of the way down", async ({
    page,
  }) => {
    const { picture, wide, high, where } = await seen(
      await openAlone(page, "light-corridor", `style=road&${still}&dust=0&poles=0`),
    );
    expect(most(where((_, y) => y < 0.22))).toBeLessThan(10);
    const rows = Array.from({ length: high }, (_, row) =>
      most(where((_x, y) => Math.floor(y * high) === row)),
    );
    const horizon = rows.findIndex((most) => most > 40) / high;
    expect(horizon).toBeGreaterThan(0.26);
    expect(horizon).toBeLessThan(0.4);
    // The left side is warmer than the right one, all the way down.
    const warmth = (from: number, right: boolean) => {
      const tones = picture.flatMap(([r = 0, g = 0, b = 0], i) => {
        const [x, y] = [(i % wide) / wide, Math.floor(i / wide) / high];
        const lit = Math.max(r, g, b) > 70 && y > from && y < from + 0.2;
        return lit && x > 0.5 === right ? [(r - b) / Math.max(r, g, b)] : [];
      });
      return mean(tones);
    };
    expect(warmth(0.78, false)).toBeGreaterThan(warmth(0.78, true) + 0.4);
    expect(most(where((_, y) => y > 0.9))).toBeGreaterThan(150);
  });

  for (const style of ["fall", "road"])
    test(`${style}: press and hold makes it rush, and letting go brings it back`, async ({
      page,
    }) => {
      const field = await openAlone(
        page,
        "light-corridor",
        `style=${style}&${still}&followPointer=false`,
      );
      const rest = await settled(field);
      const box = await field.boundingBox();
      if (!box) throw new Error("no box");
      await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.6);
      await page.mouse.down();
      // The press's own wave is over by the time the picture holds still.
      await passes(page, 2_600);
      const held = await settled(field);
      expect(apart(rest, held)).toBeGreaterThan(1.5);
      await page.mouse.up();
      await expect
        .poll(async () => apart(rest, await patches(field)), { timeout: 30_000 })
        .toBeLessThan(0.3);
    });

  test("every style moves by itself", async ({ page }) => {
    for (const style of Object.keys(lightCorridorHomes)) {
      const field = await openAlone(
        page,
        "light-corridor",
        `style=${style}&entrance=false&grain=0`,
      );
      const first = await patches(field);
      await expect
        .poll(async () => apart(first, await patches(field)), { message: style, timeout: 30_000 })
        .toBeGreaterThan(0.6);
    }
  });

  for (const style of Object.keys(lightCorridorHomes))
    test(`${style}: quick clicks never make its light jump`, async ({ page }) => {
      const query = `style=${style}&entrance=false&quietZone=off`;
      const field = await openAlone(page, "light-corridor", query);
      const box = await field.boundingBox();
      if (!box) throw new Error("no box");
      const watched = everyFrame(field, 4_000);
      // More clicks than are kept at once, so the oldest gives way again and again. All in one
      // place: a pointer that jumps about moves the lines themselves, which isn't a flash.
      for (let i = 0; i < 10; i++) {
        await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.6);
        await passes(page, 180);
      }
      const frames = await watched;
      expect(frames.length).toBeGreaterThan(60);
      const { most, patch } = jumps(frames);
      test.info().annotations.push({
        type: "measured",
        description: `in 50 ms the box changes by ${most.toFixed(3)} and a patch by ${patch.toFixed(3)} of full light at most`,
      });
      expect(most, "the box in 50 ms").toBeLessThan(0.03);
      expect(patch, "a patch in 50 ms").toBeLessThan(0.3);
    });

  test("grain roughens the light of every style", async ({ page }) => {
    for (const style of Object.keys(lightCorridorHomes)) {
      const pictures: number[][][] = [];
      for (const grain of [0, 1]) {
        const query = `style=${style}&entrance=false&speed=0&quietZone=off&grain=${grain}`;
        pictures.push(await patches(await openAlone(page, "light-corridor", query), 384, 192));
      }
      expect.soft(apart(pictures[0] ?? [], pictures[1] ?? []), style).toBeGreaterThan(0.3);
    }
  });

  test("draws in the theme's colours, and again when the mode or a colour changes", async ({
    page,
  }) => {
    const green = (picture: number[][]) =>
      picture.filter(([r = 0, g = 0, b = 0]) => g > r + 12 && g > b + 12).length;
    const own = "color=%2300ff44&color2=%2300ff44&color3=transparent&pulseColor=%2300ff44";
    expect(green(await patches(await openAlone(page, "light-corridor", still), 96, 48))).toBe(0);
    const dark = await patches(await openAlone(page, "light-corridor", `${still}&${own}`), 96, 48);
    expect(green(dark)).toBeGreaterThan(60);
    await page.emulateMedia({ colorScheme: "light" });
    const field = page.locator("[data-slot=light-corridor]");
    await expect
      .poll(async () => mean(lightness(await patches(field, 96, 48))))
      .toBeGreaterThan(mean(lightness(dark)) + 60);
  });
});
