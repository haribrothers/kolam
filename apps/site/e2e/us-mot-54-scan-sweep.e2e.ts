import { expect, test } from "@playwright/test";
import { controls } from "../../../packages/ui/src/scan-sweep/controls";
import { controlsByStyle } from "../../../packages/ui/src/scan-sweep/looks";
import { scanSweepHomes, scanSweepPresets } from "../../../packages/ui/src/scan-sweep/presets";
import { apart, lightness, patches, settled } from "./support/patches";
import { openAlone, testShaderStyles } from "./support/shader-styles";

testShaderStyles({
  story: "US-MOT-54",
  item: "scan-sweep",
  component: "ScanSweep",
  mark: "data-scan",
  homes: scanSweepHomes,
  presets: scanSweepPresets,
  controls,
  controlsByStyle,
  elsewhere: ["grain"],
});

const high = 48;
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const share = (values: number[], is: (value: number) => boolean) =>
  values.filter(is).length / values.length;
const still = "entrance=false&speed=0&quietZone=off&grain=0";
const bare = `${still}&contacts=0&clutter=0&glow=0`;

/** A box's picture in square patches, 48 down, and its light at a place on the dial. */
async function dial(field: Parameters<typeof patches>[0]) {
  const box = await field.boundingBox();
  if (!box) throw new Error("no box");
  const wide = Math.round((box.width / box.height) * high);
  const light = lightness(await patches(field, wide, high));
  // The outer ring lies at 0.9 of the dial's own share of the box.
  const ring = (far: number) =>
    Array.from({ length: 72 }, (_, i) => {
      const angle = (i / 72) * Math.PI * 2;
      const x = Math.round(wide / 2 - 0.5 + Math.cos(angle) * far * high);
      const y = Math.round(high / 2 - 0.5 + Math.sin(angle) * far * high);
      return light[y * wide + x] ?? 0;
    });
  return { box, wide, light, ring };
}

test.describe("US-MOT-54 scan-sweep: what each style shows", () => {
  test.use({ colorScheme: "dark" });

  test("round: the whole dial is in view, with a bright arm and a glow that fades behind it", async ({
    page,
  }) => {
    const { wide, light, ring } = await dial(await openAlone(page, "scan-sweep", bare));
    const ground = Math.min(...light);
    // Empty margins at the two sides.
    for (const x of [0, 1, wide - 2, wide - 1])
      for (let y = 0; y < high; y++) expect(light[y * wide + x]).toBeLessThan(ground + 4);
    const round = ring(0.28).map((value) => value - ground);
    const arm = round.indexOf(Math.max(...round));
    const behind = (steps: number) => round[(arm - steps + 72) % 72] ?? 0;
    expect(behind(0)).toBeGreaterThan(60);
    // Strongest at the arm, and gone after about a third of a turn.
    expect(behind(4)).toBeGreaterThan(behind(16) + 8);
    expect(behind(34)).toBeLessThan(12);
    expect(round[(arm + 5) % 72]).toBeLessThan(14);
  });

  test("round: the arm goes round once every 4 s", async ({ page }) => {
    const query = "entrance=false&quietZone=off&contacts=0&clutter=0&glow=0&grain=0";
    const field = await openAlone(page, "scan-sweep", query);
    const turns: { at: number; angle: number }[] = [];
    const start = Date.now();
    while (Date.now() - start < 2_500) {
      const before = Date.now();
      const { ring } = await dial(field);
      const round = ring(0.28);
      turns.push({
        at: (before + Date.now()) / 2,
        angle: round.indexOf(Math.max(...round)) / 72,
      });
    }
    let turned = 0;
    for (const [i, { angle }] of turns.slice(1).entries())
      turned += (angle - (turns[i]?.angle ?? 0) + 1) % 1;
    const seconds = ((turns.at(-1)?.at ?? 0) - (turns[0]?.at ?? 0)) / 1000;
    expect(seconds / turned).toBeGreaterThan(3.2);
    expect(seconds / turned).toBeLessThan(4.8);
  });

  test("round: pulse draws whole rings in place of the arm", async ({ page }) => {
    const { ring, light } = await dial(await openAlone(page, "scan-sweep", `${bare}&mode=pulse`));
    const ground = Math.min(...light);
    const rings = Array.from({ length: 18 }, (_, i) => ring(0.04 + i * 0.023));
    const hottest = rings.sort((a, b) => mean(b) - mean(a))[0] ?? [];
    // It is lit all the way round.
    expect(Math.min(...hottest)).toBeGreaterThan(ground + 15);
  });

  test("round: tilt lays the dial back like a floor, wider than it is high and lower than the middle", async ({
    page,
  }) => {
    const { wide, light } = await dial(
      await openAlone(page, "scan-sweep", `${bare}&tilt=65&gridOpacity=1&trail=0`),
    );
    const ground = Math.min(...light);
    const lit = light.flatMap((value, i) =>
      value > ground + 8 ? [[i % wide, Math.floor(i / wide)] as const] : [],
    );
    const [xs, ys] = [lit.map(([x]) => x), lit.map(([, y]) => y)];
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(
      (Math.max(...ys) - Math.min(...ys)) * 1.5,
    );
    // The near side is larger than the far one.
    expect(Math.max(...ys) - high / 2).toBeGreaterThan(high / 2 - Math.min(...ys));
  });

  test("round: the grid near the pointer lights up, and only there", async ({ page }) => {
    const field = await openAlone(page, "scan-sweep", bare);
    const before = lightness(await settled(field));
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    await page.mouse.move(box.x + box.width / 2 - box.height * 0.2, box.y + box.height * 0.6);
    const more = lightness(await settled(field)).map((value, i) => value - (before[i] ?? 0));
    const most = more.indexOf(Math.max(...more));
    expect(Math.max(...more)).toBeGreaterThan(6);
    const x = ((most % 24) + 0.5) / 24;
    const y = (Math.floor(most / 24) + 0.5) / 12;
    expect(Math.abs(x - (0.5 - (box.height / box.width) * 0.2))).toBeLessThan(0.13);
    expect(Math.abs(y - 0.6)).toBeLessThan(0.2);
    // The far side of the dial stays as it was.
    expect(Math.abs(mean(more.filter((_, i) => i % 24 >= 16)))).toBeLessThan(0.6);
  });

  test("lines: one hot line with a tail that cools behind it, over an almost dark box", async ({
    page,
  }) => {
    const field = await openAlone(page, "scan-sweep", `style=lines&${still}&waveHeight=0`);
    const light = lightness(await patches(field, 24, 96));
    const rows = Array.from({ length: 96 }, (_, y) => mean(light.slice(y * 24, (y + 1) * 24)));
    const ground = Math.min(...rows);
    const head = rows.indexOf(Math.max(...rows));
    expect((rows[head] ?? 0) - ground).toBeGreaterThan(50);
    expect(share(light, (value) => value < ground + 14)).toBeGreaterThan(0.6);
    /** How bright the brightest line is, so many lines behind the head. */
    const gap = 96 / 17;
    const behind = (lines: number) => {
      const from = Math.round(head - lines * gap);
      return Math.max(...[-2, -1, 0, 1, 2].map((d) => rows[(from + d + 96) % 96] ?? 0)) - ground;
    };
    expect(behind(1)).toBeGreaterThan(behind(4));
    expect(behind(4)).toBeGreaterThan(behind(9));
    expect(behind(-2)).toBeLessThan(behind(1) / 2);
  });

  test("lines: the scan travels across them, and the other way with a speed below 0", async ({
    page,
  }) => {
    for (const speed of [1, -1]) {
      const query = `style=lines&entrance=false&quietZone=off&waveHeight=0&speed=${speed}`;
      const field = await openAlone(page, "scan-sweep", query);
      const steps: number[] = [];
      let last: number | undefined;
      for (let i = 0; i < 8; i++) {
        const light = lightness(await patches(field, 4, 96));
        const head = Math.floor(light.indexOf(Math.max(...light)) / 4);
        if (last !== undefined) steps.push(head - last);
        last = head;
      }
      const way = steps.filter((step) => Math.abs(step) < 48 && step !== 0).map(Math.sign);
      expect(Math.abs(way.reduce((sum, one) => sum + one, 0))).toBeGreaterThanOrEqual(
        way.length * 0.7,
      );
      expect(Math.sign(way.reduce((sum, one) => sum + one, 0))).toBe(speed);
    }
  });

  test("grain roughens the light of both styles", async ({ page }) => {
    for (const style of ["round", "lines"]) {
      const seen: number[][][] = [];
      for (const grain of [0, 1]) {
        const query = `style=${style}&entrance=false&speed=0&quietZone=off&grain=${grain}`;
        seen.push(await patches(await openAlone(page, "scan-sweep", query), 384, 192));
      }
      expect.soft(apart(seen[0] ?? [], seen[1] ?? []), style).toBeGreaterThan(0.5);
    }
  });

  test("lines: a click sends a ring of light out that leaves the far lines dark", async ({
    page,
  }) => {
    const field = await openAlone(page, "scan-sweep", `style=lines&${still}&followPointer=false`);
    await settled(field);
    const rest = lightness(await patches(field, 96, 48));
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.5);
    const columns: number[] = [];
    await expect
      .poll(
        async () => {
          const more = lightness(await patches(field, 96, 48)).map(
            (value, i) => value - (rest[i] ?? 0),
          );
          const lit = more.flatMap((value, i) => (value > 8 ? [i % 96] : []));
          if (lit.length > 1) columns.push(Math.max(...lit) - Math.min(...lit));
          return Math.max(...columns, 0) - (columns[0] ?? 0);
        },
        { intervals: [60], timeout: 3_000 },
      )
      .toBeGreaterThanOrEqual(12);
    // The lines at the far side were never lit.
    expect(Math.max(...columns)).toBeLessThan(90);
  });

  test("draws in the theme's colours, and again when the mode or a colour changes", async ({
    page,
  }) => {
    const green = (picture: number[][]) =>
      picture.filter(([r = 0, g = 0, b = 0]) => g > r + 12 && g > b + 12).length;
    expect(green(await patches(await openAlone(page, "scan-sweep", still)))).toBe(0);
    const own = await patches(await openAlone(page, "scan-sweep", `${still}&color2=%2300ff44`));
    expect(green(own)).toBeGreaterThan(12);
    await page.emulateMedia({ colorScheme: "light" });
    const light = await patches(page.locator("[data-slot=scan-sweep]"));
    expect(mean(lightness(light))).toBeGreaterThan(mean(lightness(own)) + 60);
  });
});
