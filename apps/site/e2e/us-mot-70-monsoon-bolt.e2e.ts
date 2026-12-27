import { expect, type Locator, test } from "@playwright/test";
import { controls } from "../../../packages/ui/src/monsoon-bolt/controls";
import { monsoonBoltPresets } from "../../../packages/ui/src/monsoon-bolt/presets";
import { flashes, libraryViewport, openTogether } from "./support/library-rules";
import { passes } from "./support/page-clock";
import {
  apart,
  drawing,
  everyFrame,
  jumps,
  lightness,
  onStage,
  patches,
  settled,
} from "./support/patches";
import { openAlone, testShaderStyles } from "./support/shader-styles";

const item = "monsoon-bolt";

// It has one style, named by its slot.
testShaderStyles({
  story: "US-MOT-70",
  item,
  component: "MonsoonBolt",
  mark: "data-slot",
  homes: { [item]: "first-monsoon" },
  presets: monsoonBoltPresets,
  controls,
  controlsByStyle: { [item]: Object.keys(controls.shape) },
  // Spread shows with two bolts or more, so it has a test of its own.
  unseen: ["grain", "spread"],
  sparse: true,
});

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const still = "entrance=false&speed=0&quietZone=off&grain=0";

/** The box's light over its ground, row by row, and how far across each row the light is. */
async function rows(field: Locator, high = 200) {
  const box = await field.boundingBox();
  if (!box) throw new Error("no box");
  const wide = Math.round((box.width / box.height) * high);
  const picture = await patches(field, wide, high);
  const light = lightness(picture);
  const ground = [...light].sort((a, b) => a - b)[Math.floor(light.length / 2)] ?? 0;
  const over = light.map((value) => Math.max(0, value - ground));
  const list = Array.from({ length: high }, (_, y) => over.slice(y * wide, (y + 1) * wide));
  return {
    box,
    wide,
    picture,
    over,
    list,
    /** Where the brightest place of each row is, as a share of the width. */
    line: list.map((row) => (row.indexOf(Math.max(...row)) + 0.5) / wide),
  };
}

/** The most times in one second that a light rises and falls back by a tenth. */
function swings(samples: { at: number; value: number }[]): number {
  const turns: number[] = [];
  let [low, high, rising] = [samples[0]?.value ?? 0, samples[0]?.value ?? 0, true];
  for (const { at, value } of samples) {
    if (rising) {
      high = Math.max(high, value);
      if (value < high - 0.1) [rising, low] = [false, value];
    } else {
      low = Math.min(low, value);
      if (value > low + 0.1) {
        [rising, high] = [true, value];
        turns.push(at);
      }
    }
  }
  return Math.max(
    0,
    ...turns.map((from) => turns.filter((t) => t >= from && t < from + 1000).length),
  );
}

test.describe("US-MOT-70 monsoon-bolt: what it shows", () => {
  test.use({ colorScheme: "dark" });

  test("one crooked, white-hot bolt runs from the top edge to the bottom of an empty box", async ({
    page,
  }) => {
    const { over, list, line, picture } = await rows(await openAlone(page, item, still), 240);
    // At least four fifths of the box is empty.
    expect(over.filter((value) => value < 8).length / over.length).toBeGreaterThan(0.8);
    for (const [y, row] of list.entries()) expect(Math.max(...row), `row ${y}`).toBeGreaterThan(40);
    const white = Math.max(...picture.map((rgb) => Math.min(...rgb)));
    expect(white).toBeGreaterThan(220);
    // It turns back many times on its way, and never runs far from the middle.
    const steps = line.slice(1).map((x, i) => Math.sign(x - (line[i] ?? 0)));
    const ways = steps.filter((step) => step !== 0);
    expect(ways.filter((way, i) => i > 0 && way !== ways[i - 1]).length).toBeGreaterThan(8);
    expect(Math.max(...line) - Math.min(...line)).toBeGreaterThan(0.03);
    expect(mean(line)).toBeGreaterThan(0.35);
    expect(mean(line)).toBeLessThan(0.65);
  });

  test("branches split off and die out, and without them only the bolt is left", async ({
    page,
  }) => {
    const lit = async (branches: number) => {
      const query = `${still}&glow=0&branches=${branches}`;
      const { list, line, wide } = await rows(await openAlone(page, item, query), 240);
      // Light well away from the bolt itself.
      return list.flatMap((row, y) =>
        row.filter((value, x) => value > 10 && Math.abs((x + 0.5) / wide - (line[y] ?? 0)) > 0.03),
      ).length;
    };
    const [none, some, many] = [await lit(0), await lit(4), await lit(8)];
    expect(none).toBeLessThan(20);
    expect(some).toBeGreaterThan(none + 60);
    expect(many).toBeGreaterThan(some * 1.2);
  });

  test("two or more bolts stand further apart with more spread", async ({ page }) => {
    const apartBy = async (spread: number) => {
      const query = `${still}&bolts=2&branches=0&glow=0&spread=${spread}`;
      const { list, wide } = await rows(await openAlone(page, item, query));
      return mean(
        list.slice(0, 20).map((row) => {
          const lit = row.flatMap((value, x) => (value > 40 ? [x / wide] : []));
          return Math.max(...lit) - Math.min(...lit);
        }),
      );
    };
    expect(await apartBy(1)).toBeGreaterThan((await apartBy(0.3)) + 0.2);
  });

  test("its path crawls without stopping, in small steps", async ({ page }) => {
    const field = await openAlone(page, item, "entrance=false&quietZone=off&grain=0");
    const first = (await rows(field)).line;
    await expect
      .poll(
        async () => mean((await rows(field)).line.map((x, i) => Math.abs(x - (first[i] ?? 0)))),
        { timeout: 30_000 },
      )
      .toBeGreaterThan(0.012);
  });

  test("bends toward the pointer, where it grows branches, and eases back", async ({ page }) => {
    const field = await openAlone(page, item, `${still}&glow=0`);
    await settled(field);
    const rest = await rows(field);
    const { box } = rest;
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.5, { steps: 6 });
    await settled(field);
    const touched = await rows(field);
    const band = (line: number[], from: number, to: number) =>
      mean(line.slice(from * line.length, to * line.length));
    expect(band(touched.line, 0.42, 0.58)).toBeGreaterThan(band(rest.line, 0.42, 0.58) + 0.03);
    expect(Math.abs(band(touched.line, 0, 0.08) - band(rest.line, 0, 0.08))).toBeLessThan(0.03);
    const beyond = ({ list, wide }: typeof rest) =>
      list.slice(70, 130).flatMap((row) => row.filter((value, x) => value > 10 && x / wide > 0.6))
        .length;
    expect(beyond(touched)).toBeGreaterThan(beyond(rest) + 10);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 200);
    await settled(field);
    expect(apart(rest.picture, (await rows(field)).picture)).toBeLessThan(0.3);
  });

  test("a click brings a bolt down to that place, and it fades", async ({ page }) => {
    const query = `${still}&followPointer=false&branches=0&glow=0&angle=0`;
    const field = await openAlone(page, item, query);
    await settled(field);
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    const [x, y] = [0.82, 0.6];
    const [wide, high] = [96, 60];
    const watched = everyFrame(field, 5_000, wide, high);
    await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
    // The light on the side of the click, row by row, well away from the bolt itself.
    const sides = (await watched).map(({ light }) =>
      Array.from({ length: high }, (_, row) =>
        Math.max(...light.slice(Math.round((row + 0.64) * wide), (row + 1) * wide)),
      ),
    );
    const best = sides.reduce((most, one) => (mean(one) > mean(most) ? one : most));
    // It ended where the click was: light just above it, none just under it.
    expect(Math.max(...best.slice(high * (y - 0.07), high * y))).toBeGreaterThan(0.1);
    expect(Math.max(...best.slice(high * (y + 0.06)))).toBeLessThan(0.03);
    expect(Math.max(...best.slice(0, 4))).toBeGreaterThan(0.1);
    expect(mean(sides.at(-1) ?? [])).toBeLessThan(0.002);
  });

  test("the Strike button brings one down too, even with clicks turned off", async ({ page }) => {
    const field = await openAlone(page, item, `${still}&clickEffect=false&followPointer=false`);
    const rest = await settled(field);
    await field.click({ position: { x: 40, y: 40 } });
    await passes(page, 300);
    expect(apart(rest, await patches(field))).toBeLessThan(0.05);
    await field.getByRole("button", { name: "Strike" }).click();
    await expect
      .poll(async () => apart(rest, await patches(field)), { intervals: [100], timeout: 30_000 })
      .toBeGreaterThan(0.4);
  });

  test("grain roughens its light", async ({ page }) => {
    const pictures: number[][][] = [];
    for (const grain of [0, 1]) {
      const query = `entrance=false&speed=0&quietZone=off&grain=${grain}`;
      pictures.push(await patches(await openAlone(page, item, query), 384, 192));
    }
    expect(apart(pictures[0] ?? [], pictures[1] ?? [])).toBeGreaterThan(0.1);
  });

  test("is deep ink on a light page, as empty as on a dark one", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    const light = lightness(await patches(await openAlone(page, item, still), 320, 160));
    const ground = Math.max(...light);
    expect(Math.min(...light)).toBeLessThan(ground - 130);
    expect(light.filter((value) => value > ground - 8).length / light.length).toBeGreaterThan(0.8);
  });
});

test.describe("US-MOT-70 monsoon-bolt never flashes", () => {
  test.use({ colorScheme: "dark" });

  for (const [when, query] of [
    ["by itself", "waver=1&speed=3&quietZone=off"],
    ["as it comes down", "quietZone=off"],
    ["right after a click", "quietZone=off&brightness=2"],
    ["under quick clicks and strikes", "quietZone=off&brightness=2&waver=1&bolts=4"],
  ] as const)
    test(`its light never jumps, and changes at most 3 times a second, ${when}`, async ({
      page,
    }) => {
      const field = await openAlone(
        page,
        item,
        when === "as it comes down" ? query : `${query}&entrance=false`,
      );
      const box = await field.boundingBox();
      if (!box) throw new Error("no box");
      const watched = everyFrame(field, 5_000);
      const clicks = when.includes("quick") ? 24 : when.includes("click") ? 1 : 0;
      // The pointer stays in one place: one that jumps about pulls the bolts with it, which isn't
      // a flash. The button is pressed from the keyboard.
      for (let i = 0; i < clicks; i++) {
        await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.7);
        if (clicks > 1) {
          await field.getByRole("button", { name: "Strike" }).press("Enter");
          await passes(page, 90);
        }
      }
      const frames = await watched;
      // Frames enough to see four changes in a second.
      expect(frames.length).toBeGreaterThan(60);
      const whole = frames.map(({ at, light }) => ({ at, value: mean(light) }));
      const { most, patch } = jumps(frames);
      test.info().annotations.push({
        type: "measured",
        description: `${frames.length} frames; in 50 ms the box changes by ${most.toFixed(3)} and a patch by ${patch.toFixed(3)} of full light at most`,
      });
      expect(most, "the box in 50 ms").toBeLessThan(0.03);
      // Even at twice the brightness no part goes from dark to full in less than a sixth of a second.
      expect(patch, "a patch in 50 ms").toBeLessThan(0.3);
      expect(swings(whole), "the box").toBeLessThanOrEqual(3);
      for (let place = 0; place < 24 * 12; place++)
        expect(
          swings(frames.map(({ at, light }) => ({ at, value: light[place] ?? 0 }))),
          `patch ${place}`,
        ).toBeLessThanOrEqual(3);
    });

  test("the flash rule holds in every preset while bolts come down", async ({ page }) => {
    await page.setViewportSize(libraryViewport);
    const all = Object.keys(monsoonBoltPresets).map((name) => ({
      name,
      url: `/backgrounds/${item}/playground?preset=${name}`,
    }));
    const opened = await openTogether(page, all);
    for (const { frame } of opened.frames) await drawing(onStage(frame, item));
    const watched = flashes(page, opened, 4_000);
    for (let i = 0; i < 3; i++)
      for (const { frame } of opened.frames)
        await onStage(frame, item).getByRole("button", { name: "Strike" }).click();
    expect(await watched).toEqual([]);
    expect(opened.errors).toEqual([]);
  });
});
