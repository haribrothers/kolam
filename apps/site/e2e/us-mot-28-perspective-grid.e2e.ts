import { expect, type Page, test } from "@playwright/test";
import { controls } from "../../../packages/ui/src/perspective-grid/controls";
import { controlsByShape, scanControls } from "../../../packages/ui/src/perspective-grid/looks";
import {
  perspectiveGridHomes,
  perspectiveGridPresets,
} from "../../../packages/ui/src/perspective-grid/presets";
import { lookAfter } from "./support/page-clock";
import { apart, lightness, patches, settled } from "./support/patches";
import { openAlone, testShaderStyles } from "./support/shader-styles";

testShaderStyles({
  story: "US-MOT-28",
  item: "perspective-grid",
  component: "PerspectiveGrid",
  mark: "data-shape",
  prop: "shape",
  homes: perspectiveGridHomes,
  presets: perspectiveGridPresets,
  controls,
  controlsByStyle: controlsByShape,
  // A floor scans only when told to, and then a room's scan controls show for it too.
  needs: { floor: Object.fromEntries(scanControls.map((name) => [name, "scan=true"])) },
  // How it answers the pointer and a click, and points too fine for coarse patches. Their own tests
  // are below.
  unseen: ["grain", "lean", "clickStyle", "color3", "seed"],
});

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const still = "entrance=false&speed=0&quietZone=off&grain=0";
const open = (page: Page, query: string) =>
  openAlone(page, "perspective-grid", `${still}&${query}`);
const [wide, high] = [48, 48];
const rowsOf = (light: number[]) =>
  Array.from({ length: high }, (_, y) => mean(light.slice(y * wide, (y + 1) * wide)));

test.describe("US-MOT-28 perspective-grid: what each shape shows", () => {
  test.use({ colorScheme: "dark" });

  test("floor: a bright, level horizon above the middle, under an empty upper part", async ({
    page,
  }) => {
    const light = lightness(await patches(await open(page, "shape=floor"), wide, high));
    const rows = rowsOf(light);
    const ground = Math.min(...rows);
    const horizon = rows.indexOf(Math.max(...rows));
    expect(horizon / high).toBeGreaterThan(0.3);
    expect(horizon / high).toBeLessThan(0.5);
    expect(rows[horizon]).toBeGreaterThan(ground + 40);
    // Empty above it, and the floor in front of it is drawn.
    expect(mean(rows.slice(0, Math.floor(horizon * 0.6)))).toBeLessThan(ground + 3);
    expect(mean(rows.slice(40))).toBeGreaterThan(ground + 12);
  });

  test("floor: lines are crisp in front and gone before they crowd at the horizon", async ({
    page,
  }) => {
    const field = await open(page, "shape=floor&glow=0&points=false&reflection=0");
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    const [w, h] = [Math.round(box.width), Math.round(box.height)];
    const light = lightness(await patches(field, w, h));
    /** How much the light leaps along one row of pixels, at a share of the height. */
    const leaps = (at: number) => {
      const y = Math.round(h * at);
      const row = light.slice(y * w, (y + 1) * w);
      return Math.max(...row.slice(1).map((value, x) => Math.abs(value - (row[x] ?? 0))));
    };
    const front = Math.max(leaps(0.9), leaps(0.93), leaps(0.96));
    expect(front).toBeGreaterThan(40);
    expect(Math.max(leaps(0.47), leaps(0.48))).toBeLessThan(front / 3);
  });

  test("floor: lines near the pointer light up, and only there", async ({ page }) => {
    const field = await open(page, "shape=floor&lean=0");
    const before = lightness(await settled(field));
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.8);
    const more = lightness(await settled(field)).map((value, i) => value - (before[i] ?? 0));
    const most = more.indexOf(Math.max(...more));
    expect(Math.max(...more)).toBeGreaterThan(6);
    expect(Math.abs(((most % 24) + 0.5) / 24 - 0.25)).toBeLessThan(0.15);
    expect(Math.abs((Math.floor(most / 24) + 0.5) / 12 - 0.8)).toBeLessThan(0.2);
    expect(Math.abs(mean(more.filter((_, i) => i % 24 >= 18)))).toBeLessThan(1);
  });

  for (const shape of ["floor", "room"])
    test(`${shape}: color3 lights the place under the pointer, and the seed moves the points`, async ({
      page,
    }) => {
      const lit: number[][][] = [];
      for (const color of ["%2300ff66", "%23ff3300"]) {
        const field = await open(page, `shape=${shape}&lean=0&scan=false&color3=${color}`);
        const box = await field.boundingBox();
        if (!box) throw new Error("no box");
        await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.8);
        lit.push(await settled(field));
      }
      expect(apart(lit[0] ?? [], lit[1] ?? [])).toBeGreaterThan(0.4);
      const points: number[][][] = [];
      for (const seed of [108, 5])
        points.push(
          await patches(await open(page, `shape=${shape}&scan=false&seed=${seed}`), 192, 96),
        );
      expect(apart(points[0] ?? [], points[1] ?? [])).toBeGreaterThan(0.1);
    });

  test("room: darker with distance and in the corners, with a far wall a third of the box wide", async ({
    page,
  }) => {
    const query = "shape=room&scan=false&points=false&glow=0&lean=0";
    const light = lightness(await patches(await open(page, query), wide, high));
    const part = (left: number, top: number, right: number, bottom: number) =>
      mean(
        light.filter((_, i) => {
          const [x, y] = [((i % wide) + 0.5) / wide, (Math.floor(i / wide) + 0.5) / high];
          return x > left && x < right && y > top && y < bottom;
        }),
      );
    const far = part(0.36, 0.36, 0.64, 0.64);
    const near = part(0, 0.35, 0.08, 0.65);
    expect(near).toBeGreaterThan(far + 8);
    // Where floor and wall meet it is darker than in the middle of either.
    expect(part(0.1, 0.84, 0.16, 0.9)).toBeLessThan(part(0.4, 0.88, 0.6, 0.98));
  });

  test("room: a frame of light on all four sides runs to the far wall", async ({ page }) => {
    const field = await openAlone(
      page,
      "perspective-grid",
      "shape=room&entrance=false&quietZone=off&grain=0&points=false&lean=0&scanTime=8&scanPause=1",
    );
    /** How far the frame is from the middle of the box on each side, as a share of the box. */
    const frame = async () => {
      const light = lightness(await patches(field, 96, 96));
      const line = (along: (i: number) => number) => {
        const values = Array.from({ length: 48 }, (_, i) => light[along(i)] ?? 0);
        const top = Math.max(...values);
        if (top <= 110) return undefined;
        // The middle of the light: a frame near the viewer is several patches wide, all as bright.
        const weights = values.map((value) => (value / top) ** 12);
        const whole = weights.reduce((sum, one) => sum + one, 0);
        return (48 - weights.reduce((sum, one, i) => sum + one * i, 0) / whole) / 96;
      };
      return [
        line((i) => 50 * 96 + i),
        line((i) => 50 * 96 + 95 - i),
        line((i) => i * 96 + 50),
        line((i) => (95 - i) * 96 + 50),
      ];
    };
    const seen: number[][] = [];
    test.slow();
    for (let i = 0; seen.length < 6 && i < 80; i++) {
      const sides = await lookAfter(page, async () => {}, 250, frame);
      if (sides.every((side) => side !== undefined) && (seen.length > 0 || (sides[0] ?? 0) > 0.28))
        seen.push(sides as number[]);
      else if (seen.length > 0) break;
    }
    expect(seen.length).toBeGreaterThan(2);
    for (const [left = 0, right = 0, top = 0, bottom = 0] of seen) {
      expect(Math.abs(left - right)).toBeLessThan(0.04);
      expect(Math.abs(top - bottom)).toBeLessThan(0.04);
    }
    const first = seen[0]?.[0] ?? 0;
    expect(seen.at(-1)?.[0]).toBeLessThan(first - 0.03);
  });

  test("room: the view shifts with the pointer, as at a window", async ({ page }) => {
    const field = await open(page, "shape=room&scan=false&points=false&pointerPull=1&glow=0");
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    /** The columns where the far wall is: the dark part in the middle row. */
    const wall = async (at: number) => {
      await page.mouse.move(box.x + box.width * at, box.y + box.height * 0.97);
      await settled(field);
      const light = lightness(await patches(field, 96, 48));
      const row = Array.from({ length: 96 }, (_, x) =>
        mean(Array.from({ length: 8 }, (__, y) => light[(20 + y) * 96 + x] ?? 0)),
      );
      const dark = [...row].sort((a, b) => a - b)[14] ?? 0;
      return mean(row.flatMap((value, x) => (value <= dark ? [x] : [])));
    };
    const [left, right] = [await wall(0.06), await wall(0.94)];
    expect(Math.abs(left - right)).toBeGreaterThan(2);
  });
});
