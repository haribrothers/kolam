import { expect, type Locator, type Page, test } from "@playwright/test";
import { controls } from "../../../packages/ui/src/colour-wash/controls";
import { controlsByStyle } from "../../../packages/ui/src/colour-wash/looks";
import { colourWashHomes, colourWashPresets } from "../../../packages/ui/src/colour-wash/presets";
import { openAnimation, showRail } from "./support/animation-playground";
import { lookAfter, passes } from "./support/page-clock";
import { apart, lightness, patches, settled } from "./support/patches";
import { openAlone, testShaderStyles } from "./support/shader-styles";

const ofGooey = ["stickiness", "stretch", "wobble", "outline", "lineWidth", "ringCount"];

testShaderStyles({
  item: "colour-wash",
  component: "ColourWash",
  mark: "data-wash",
  story: "US-MOT-72",
  homes: colourWashHomes,
  presets: colourWashPresets,
  controls,
  controlsByStyle,
  onlyWith: {
    prop: "blend",
    value: "gooey",
    controls: [...ofGooey, "pointerColor"],
    also: "outline=rings",
  },
  unseen: [
    ...["wobble", "pointerColor", "catchUp", "slatTurn", "idleLight", "colorSpeed", "grainMoves"],
    // Fine enough to vanish in patches; a test below looks at it in pixels.
    ...["grain", "grainSize"],
  ],
});

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const still = "entrance=false&speed=0&quietZone=off&grain=0";
const [across, down] = [96, 48];

async function boxOf(field: Locator) {
  const box = await field.boundingBox();
  if (!box) throw new Error("no box");
  return box;
}
/** The picture in pixels of the page, as how light each is, in rows. */
async function pixels(field: Locator) {
  const box = await boxOf(field);
  const [wide, high] = [Math.round(box.width), Math.round(box.height)];
  const light = lightness(await patches(field, wide, high));
  return Array.from({ length: high }, (_, y) => light.slice(y * wide, (y + 1) * wide));
}
async function pointTo(page: Page, field: Locator, x: number, y: number) {
  const box = await boxOf(field);
  await page.mouse.move(box.x + box.width * (x - 0.05), box.y + box.height * y);
  await page.mouse.move(box.x + box.width * x, box.y + box.height * y, { steps: 6 });
}

test.describe("US-MOT-72 colour-wash: what each style shows", () => {
  test.use({ colorScheme: "dark" });

  test("flow: one gradient over the whole box, from an almost black third through one family of colour to a pale corner", async ({
    page,
  }) => {
    const picture = await patches(await openAlone(page, "colour-wash", still), across, down);
    const light = lightness(picture);
    const dark = light.filter((value) => value < 40).length / light.length;
    expect(dark).toBeGreaterThan(0.18);
    expect(dark).toBeLessThan(0.48);
    const part = (left: number, top: number) =>
      mean(
        light.filter((_, i) => {
          const [x, y] = [(i % across) / across, Math.floor(i / across) / down];
          return x >= left && x < left + 0.12 && y >= top && y < top + 0.12;
        }),
      );
    expect(part(0, 0.88)).toBeLessThan(40);
    expect(part(0.88, 0)).toBeGreaterThan(170);
    // Between them its colours are of one warm family, from a deep shade to a light one, and nothing
    // is a separate blob: no patch is far from the one beside it.
    const strong = picture.filter((rgb) => Math.max(...rgb) - Math.min(...rgb) > 50);
    expect(strong.length / picture.length).toBeGreaterThan(0.3);
    for (const [r = 0, g = 0, b = 0] of strong) expect(r).toBeGreaterThanOrEqual(Math.max(g, b));
    expect(strong.some((rgb) => Math.max(...rgb) < 130)).toBe(true);
    expect(strong.some((rgb) => Math.max(...rgb) > 225)).toBe(true);
    const steps = light.filter(
      (value, i) => i % across > 0 && Math.abs(value - (light[i - 1] ?? value)) > 60,
    );
    expect(steps.length / light.length).toBeLessThan(0.01);
  });

  test("flow: on a light page it starts from the page and deepens toward the other corner", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    const light = lightness(await patches(await openAlone(page, "colour-wash", still), 24, 12));
    expect(light[11 * 24]).toBeGreaterThan(240);
    expect(light[23]).toBeLessThan(110);
    expect(Math.min(...light)).toBeGreaterThan(25);
  });

  test("grain is a fine one, over every style, as large as it is told", async ({ page }) => {
    test.slow();
    for (const style of Object.keys(colourWashHomes)) {
      const rough = async (grain: string) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        const query = `style=${style}&quietZone=off&${grain}`;
        return (await pixels(await openAlone(page, "colour-wash", query))).map((row) =>
          row.map((value) => [value]),
        );
      };
      const [none, fine, large] = [
        await rough("grain=0"),
        await rough("grain=1&grainSize=1"),
        await rough("grain=1&grainSize=4"),
      ].map((rows) => rows.flat());
      const off = (one: number[][] = [], other: number[][] = []) =>
        mean(one.map(([value = 0], i) => Math.abs(value - (other[i]?.[0] ?? 0))));
      expect.soft(off(none, fine), style).toBeGreaterThan(0.5);
      expect.soft(off(fine, large), `${style}, its size`).toBeGreaterThan(0.5);
    }
  });

  test("flow: a drag pulls one colour into the next where the pointer goes, and it flows back", async ({
    page,
  }) => {
    const field = await openAlone(page, "colour-wash", still);
    const box = await boxOf(field);
    await page.mouse.move(box.x + box.width * 0.5, box.y - 60);
    const rest = await settled(field);
    const half = (picture: number[][], left: boolean) =>
      picture.filter((_, i) => i % 24 < 12 === left);
    await page.mouse.move(box.x + box.width * 0.62, box.y + box.height * 0.5);
    await passes(page, 400);
    const drag = Array.from(
      { length: 10 },
      (_, step) => () =>
        page.mouse.move(
          box.x + box.width * (0.643 + 0.023 * step),
          box.y + box.height * (0.51 + 0.01 * step),
        ),
    );
    const touched = await lookAfter(page, drag, 32, () => patches(field));
    expect(apart(half(rest, false), half(touched, false))).toBeGreaterThan(2);
    // Where the pointer wasn't, hardly anything moves.
    expect(apart(half(rest, true), half(touched, true))).toBeLessThan(
      apart(half(rest, false), half(touched, false)) / 2,
    );
    // It flows back by itself, with the pointer still there.
    await expect(async () => {
      await passes(page, 1_000);
      expect(apart(rest, await patches(field))).toBeLessThan(apart(rest, touched) / 3);
    }).toPass({ timeout: 90_000, intervals: [0] });
  });

  test("pools: soft pools that overlap, with the ground in view between them", async ({ page }) => {
    const field = await openAlone(page, "colour-wash", `style=pools&${still}`);
    const picture = await patches(field, across, down);
    const light = lightness(picture);
    const ground = light.filter((value) => value < 32).length / light.length;
    expect(ground).toBeGreaterThan(0.04);
    expect(ground).toBeLessThan(0.6);
    const warm = picture.filter(([r = 0, , b = 0]) => r > b + 50).length / picture.length;
    const cool = picture.filter(([r = 0, g = 0, b = 0]) => Math.max(g, b) > r + 30).length;
    expect(warm).toBeGreaterThan(0.08);
    expect(cool / picture.length).toBeGreaterThan(0.08);
  });

  test("gooey pools: about ten solid drops with crisp outlines on an empty ground", async ({
    page,
  }) => {
    const field = await openAlone(page, "colour-wash", `preset=lamp-oil&${still}`);
    const rows = await pixels(field);
    const [high, wide] = [rows.length, rows[0]?.length ?? 1];
    const lit = rows.map((row) => row.map((value) => value > 60));
    const all = rows.flat();
    const solid = lit.flat().filter(Boolean).length / all.length;
    expect(solid).toBeGreaterThan(0.08);
    expect(solid).toBeLessThan(0.5);
    // Crisp: hardly a pixel is between the ground and a drop.
    expect(all.filter((value) => value > 30 && value < 60).length / all.length).toBeLessThan(0.02);
    // Each body, and how wide it is. Some of the drops have merged.
    const sizes: number[] = [];
    for (let y = 0; y < high; y++)
      for (let x = 0; x < wide; x++) {
        if (!lit[y]?.[x]) continue;
        let [left, right, count] = [x, x, 0];
        const next = [[x, y]];
        while (next.length) {
          const [a = 0, b = 0] = next.pop() ?? [];
          const row = lit[b];
          if (!row?.[a]) continue;
          row[a] = false;
          count++;
          [left, right] = [Math.min(left, a), Math.max(right, a)];
          next.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
        }
        if (count > 60) sizes.push(right - left);
      }
    expect(sizes.length).toBeGreaterThanOrEqual(5);
    expect(sizes.length).toBeLessThanOrEqual(15);
    expect(Math.max(...sizes)).toBeGreaterThan(Math.min(...sizes) * 1.8);
  });

  test("gooey pools: a drop in the pointer's colour follows it", async ({ page }) => {
    const query = `preset=lamp-oil&pointerColor=chart-2&${still}`;
    const field = await openAlone(page, "colour-wash", query);
    const green = async () =>
      (await patches(field, across, down))
        .map(([r = 0, g = 0, b = 0], i) => ({ i, is: g > r + 40 && b > r + 10 }))
        .filter(({ is }) => is)
        .map(({ i }) => [((i % across) + 0.5) / across, (Math.floor(i / across) + 0.5) / down]);
    expect(await green()).toHaveLength(0);
    for (const [x, y] of [
      [0.3, 0.4],
      [0.7, 0.65],
    ] as const) {
      await pointTo(page, field, x, y);
      await expect
        .poll(
          async () => {
            const at = await green();
            if (at.length < 3) return 1;
            return Math.hypot(mean(at.map(([a = 0]) => a)) - x, mean(at.map(([, b = 0]) => b)) - y);
          },
          { timeout: 30_000 },
        )
        .toBeLessThan(0.09);
    }
  });

  test("gooey pools: outline draws them as lines, or with rings round them", async ({ page }) => {
    const share = async (outline: string) => {
      const query = `preset=lamp-oil&outline=${outline}&${still}`;
      const all = (await pixels(await openAlone(page, "colour-wash", query))).flat();
      return all.filter((value) => value > 45).length / all.length;
    };
    const [solid, line, rings] = [await share("none"), await share("line"), await share("rings")];
    expect(line).toBeLessThan(solid / 3);
    expect(rings).toBeGreaterThan(line * 1.3);
  });

  test("blinds: seven to ten slats lit by one soft light in a dark box, brightest in the middle", async ({
    page,
  }) => {
    const field = await openAlone(page, "colour-wash", `style=blinds&idleLight=center&${still}`);
    const rows = await pixels(field);
    const [high, wide] = [rows.length, rows[0]?.length ?? 1];
    const all = rows.flat();
    expect(all.filter((value) => value < 30).length / all.length).toBeGreaterThan(0.4);
    // Across the middle, each slat begins at once, at its lit edge, and fades slowly.
    const row = rows[Math.round(high / 2)] ?? [];
    const edges: { x: number; light: number }[] = [];
    for (const [x, value] of row.entries())
      if (value - (row[x - 4] ?? value) > 25 && x - (edges.at(-1)?.x ?? -99) > 12)
        edges.push({ x, light: Math.max(...row.slice(x, x + 6)) });
    expect(edges.length).toBeGreaterThanOrEqual(6);
    expect(edges.length).toBeLessThanOrEqual(10);
    const best = edges.reduce((a, b) => (b.light > a.light ? b : a));
    expect(best.light).toBeGreaterThan(190);
    expect(Math.abs(best.x / wide - 0.5)).toBeLessThan(0.2);
    expect(Math.min(edges[0]?.light ?? 255, edges.at(-1)?.light ?? 255)).toBeLessThan(best.light);
    // The corners, outside the light, are dark.
    expect(mean(rows.slice(0, 30).flatMap((one) => one.slice(0, 60)))).toBeLessThan(30);
  });

  test("blinds: the light follows the pointer, and wanders when left alone", async ({ page }) => {
    const field = await openAlone(page, "colour-wash", "style=blinds&quietZone=off&grain=0");
    /** Where the middle of the light is across the box, 0 to 1. */
    const place = async () => {
      const light = lightness(await patches(field)).map((value) => Math.max(0, value - 30));
      const sum = light.reduce((a, b) => a + b, 0);
      return light.reduce((all, value, i) => all + value * (((i % 24) + 0.5) / 24), 0) / sum;
    };
    await pointTo(page, field, 0.25, 0.5);
    await expect.poll(place, { timeout: 30_000 }).toBeLessThan(0.36);
    await pointTo(page, field, 0.75, 0.5);
    await expect.poll(place, { timeout: 30_000 }).toBeGreaterThan(0.64);
    const box = await boxOf(field);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 200);
    await passes(page, 2_500);
    const first = await place();
    await expect
      .poll(async () => Math.abs((await place()) - first), { timeout: 30_000 })
      .toBeGreaterThan(0.03);
  });

  test("the playground shows a control only while it does something", async ({ page }) => {
    const rail = async (query: string) => {
      await openAnimation(page, `/backgrounds/colour-wash/playground?${query}`);
      const props = await showRail(page, "Props");
      return (name: string) => props.locator(`[data-control="${name}"]`);
    };
    const soft = await rail("style=pools");
    for (const name of [...ofGooey, "pointerColor"]) await expect(soft(name), name).toHaveCount(0);
    const solid = await rail("style=pools&blend=gooey");
    await expect(solid("stickiness")).toHaveCount(1);
    await expect(solid("lineWidth")).toHaveCount(0);
    const ringed = await rail("style=pools&blend=gooey&outline=rings");
    for (const name of ofGooey) await expect(ringed(name), name).toHaveCount(1);
  });
});
