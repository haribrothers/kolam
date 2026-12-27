import { expect, type Locator, type Page, test } from "@playwright/test";
import { controls } from "../../../packages/ui/src/interactive-grid/controls";
import { controlsByCell, controlsByEffect } from "../../../packages/ui/src/interactive-grid/looks";
import {
  interactiveGridHomes,
  interactiveGridPresets,
} from "../../../packages/ui/src/interactive-grid/presets";
import { groupsOf, libraryViewport, openTogether, perPage } from "./support/library-rules";
import { lookAfter } from "./support/page-clock";
import { apart, drawing, lightness, onStage, patches, settled } from "./support/patches";
import { openAlone, testShaderStyles } from "./support/shader-styles";

/** Each effect's own cell, and the controls that show only with another one. */
const cells = { light: "square", ripple: "square", turn: "line", spring: "dot" };
const needs = Object.fromEntries(
  Object.entries(cells).map(([effect, cell]) => [
    effect,
    Object.fromEntries(
      Object.entries(controlsByCell)
        .filter(
          ([name, goesWith]) =>
            controlsByEffect[effect]?.includes(name) && !goesWith.includes(cell),
        )
        .map(([name, goesWith]) => [name, `cell=${goesWith[0]}`]),
    ),
  ]),
);

testShaderStyles({
  story: "US-MOT-28",
  item: "interactive-grid",
  component: "InteractiveGrid",
  mark: "data-grid",
  prop: "effect",
  homes: interactiveGridHomes,
  presets: interactiveGridPresets,
  controls,
  controlsByStyle: controlsByEffect,
  needs,
  // Fine lines and dots on an empty ground, compared where they are lit.
  sparse: true,
  // How it moves and answers the pointer and a click. A grid turned half way round looks the same,
  // so its angle has a test of its own.
  unseen: ["grain", "clickReach", "inertia", "bounce", "delay", "brush", "drift", "angle"],
});

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const still = "entrance=false&speed=0&quietZone=off&grain=0";
const open = (page: Page, query: string) =>
  openAlone(page, "interactive-grid", `${still}&${query}`);
/** Moves the pointer to a place in the box, as shares of it. */
const point = async (page: Page, field: Locator, x: number, y: number, steps = 6) => {
  const box = await field.boundingBox();
  if (!box) throw new Error("no box");
  await page.mouse.move(box.x + box.width * x, box.y + box.height * y, { steps });
};
/** How much lighter each patch has become, and where the most of it is, as shares of the box. */
const gain = (before: number[][], after: number[][]) => {
  const was = lightness(before);
  const more = lightness(after).map((value, i) => value - (was[i] ?? 0));
  const most = more.indexOf(Math.max(...more));
  return {
    more,
    most: Math.max(...more),
    x: ((most % 24) + 0.5) / 24,
    y: (Math.floor(most / 24) + 0.5) / 12,
  };
};

test.describe("US-MOT-28 interactive-grid: what each effect shows", () => {
  test.use({ colorScheme: "dark" });

  test("light: a fine grid, clearly visible at rest, that fades toward the edges", async ({
    page,
  }) => {
    const field = await open(page, "effect=light&wander=false&glow=0");
    const light = lightness(await patches(field, 48, 24));
    const ground = Math.min(...light);
    const part = (is: (x: number, y: number) => boolean) =>
      mean(light.filter((_, i) => is(((i % 48) + 0.5) / 48, (Math.floor(i / 48) + 0.5) / 24)));
    const middle = part((x, y) => Math.abs(x - 0.5) < 0.2 && Math.abs(y - 0.5) < 0.25);
    const edge = part((x) => x < 0.06 || x > 0.94);
    expect(middle).toBeGreaterThan(ground + 4);
    expect(edge).toBeLessThan(middle);
  });

  test("light: cells near the pointer light up, and go out behind it", async ({ page }) => {
    const field = await open(page, "effect=light&wander=false");
    const before = await settled(field);
    await point(page, field, 0.25, 0.6);
    await point(page, field, 0.3, 0.6);
    const { most, x, y, more } = gain(before, await patches(field));
    expect(most).toBeGreaterThan(20);
    expect(Math.abs(x - 0.3)).toBeLessThan(0.12);
    expect(Math.abs(y - 0.6)).toBeLessThan(0.2);
    expect(Math.abs(mean(more.filter((_, i) => i % 24 >= 16)))).toBeLessThan(0.5);
    await point(page, field, 0.8, 0.4, 20);
    // The cells it has passed go out one by one.
    await expect
      .poll(
        async () => mean(gain(before, await patches(field)).more.filter((_, i) => i % 24 < 9)),
        {
          timeout: 30_000,
        },
      )
      .toBeLessThan(0.5);
  });

  test("light: a light wanders over the grid before the pointer comes", async ({ page }) => {
    const field = await openAlone(
      page,
      "interactive-grid",
      "effect=light&entrance=false&quietZone=off",
    );
    const brightest = async () => {
      const light = lightness(await patches(field));
      return light.indexOf(Math.max(...light));
    };
    const first = await brightest();
    await expect.poll(brightest, { timeout: 30_000 }).not.toBe(first);
  });

  test("ripple: a glowing ring with a dark trough travels out from the middle", async ({
    page,
  }) => {
    const field = await openAlone(
      page,
      "interactive-grid",
      "effect=ripple&entrance=false&quietZone=off&wander=false&rippleEvery=10&rippleSpeed=0.4&grain=0",
    );
    /** How far from the middle the brightest place is, along the middle row, in box widths. */
    const crest = async () => {
      const light = lightness(await patches(field, 48, 24));
      const row = Array.from({ length: 24 }, (_, i) =>
        mean([11, 12].flatMap((y) => [light[y * 48 + 24 + i] ?? 0, light[y * 48 + 23 - i] ?? 0])),
      );
      const top = Math.max(...row);
      return top > 45 ? row.indexOf(top) / 48 : -1;
    };
    const seen: number[] = [];
    test.slow();
    for (let i = 0; i < 28; i++) seen.push(await lookAfter(page, async () => {}, 250, crest));
    const outward = seen.filter(
      (at, i) => i > 0 && at > (seen[i - 1] ?? 0) && (seen[i - 1] ?? 0) >= 0,
    );
    expect(outward.length).toBeGreaterThan(2);
    expect(Math.max(...seen)).toBeGreaterThan(0.2);
  });

  test("turn: strokes are brightest round the pointer, and round the middle without one", async ({
    page,
  }) => {
    const field = await open(page, "effect=turn&cell=line&wander=false");
    const before = await settled(field);
    await point(page, field, 0.22, 0.5);
    await point(page, field, 0.25, 0.5);
    const { most, x } = gain(before, await settled(field));
    expect(most).toBeGreaterThan(15);
    expect(Math.abs(x - 0.25)).toBeLessThan(0.15);
  });

  test("turn: cubes near the pointer turn and show lit sides, and the rest stay flat", async ({
    page,
  }) => {
    const field = await open(page, "preset=cube-court&wander=false&glow=0");
    const before = await settled(field);
    await point(page, field, 0.3, 0.5);
    await point(page, field, 0.35, 0.5);
    const after = await settled(field);
    const moved = (from: number, to: number) => {
      const of = (picture: number[][]) =>
        picture.filter((_, i) => (i % 24) / 24 >= from && (i % 24) / 24 < to);
      return apart(of(before), of(after));
    };
    expect(moved(0.2, 0.5)).toBeGreaterThan(5);
    expect(moved(0.85, 1)).toBeLessThan(1);
  });

  test("spring: a click pushes a lit ring of dots outward, and they come back to rest", async ({
    page,
  }) => {
    const field = await open(page, "effect=spring&wander=false&followPointer=false&glow=0");
    const before = await settled(field);
    await point(page, field, 0.5, 0.5);
    await page.mouse.down();
    await page.mouse.up();
    const spread = async () => {
      const { more } = gain(before, await patches(field));
      const lit = more.flatMap((value, i) =>
        value > 3 ? [Math.abs(((i % 24) + 0.5) / 24 - 0.5)] : [],
      );
      return Math.max(0, ...lit);
    };
    await expect.poll(spread, { intervals: [60], timeout: 30_000 }).toBeGreaterThan(0.1);
    await expect
      .poll(async () => apart(before, await patches(field)), { timeout: 30_000 })
      .toBeLessThan(0.15);
  });

  test("angle turns the grid, in every effect", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const effect of Object.keys(cells)) {
      const seen: number[][][] = [];
      for (const angle of [0, 30])
        seen.push(await patches(await open(page, `effect=${effect}&angle=${angle}`), 96, 48));
      expect.soft(apart(seen[0] ?? [], seen[1] ?? []), effect).toBeGreaterThan(0.5);
    }
  });

  test("every cell the types allow draws with every effect", async ({ page }) => {
    test.slow();
    // Room for every frame of a page: one out of view never draws.
    await page.setViewportSize(libraryViewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const effect of Object.keys(cells)) {
      const kinds = [
        ...["square", "dot", "line", "cube"].map((cell) => `cell=${cell}`),
        ...controls.shape.shape.unwrap().options.map((shape) => `cell=shape&shape=${shape}`),
      ].map((query) => ({
        name: query,
        url: `/backgrounds/interactive-grid/playground?effect=${effect}&quietZone=off&cellSize=44&${query}`,
      }));
      const seen: [string, number[][]][] = [];
      for (const group of groupsOf(kinds, perPage)) {
        const opened = await openTogether(page, group);
        for (const { name, frame } of opened.frames) {
          const field = onStage(frame, "interactive-grid");
          await drawing(field);
          const picture = await patches(field, 48, 24);
          const light = lightness(picture);
          expect
            .soft(Math.max(...light) - Math.min(...light), `${effect} ${name}`)
            .toBeGreaterThan(8);
          for (const [other, one] of seen)
            expect
              .soft(apart(one, picture), `${effect}: ${name} and ${other}`)
              .toBeGreaterThan(0.2);
          seen.push([name, picture]);
        }
        expect(opened.errors).toEqual([]);
        await page.unroute("**/library-rules");
      }
    }
  });
});
