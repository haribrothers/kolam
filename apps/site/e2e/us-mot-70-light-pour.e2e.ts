import { expect, type Locator, type Page, test } from "@playwright/test";
import type { z } from "zod";
import { controls } from "../../../packages/ui/src/light-pour/controls";
import { lightPourPresets } from "../../../packages/ui/src/light-pour/presets";
import { openAnimation } from "./support/animation-playground";
import {
  flashes,
  groupsOf,
  libraryViewport,
  openTogether,
  setHidden,
} from "./support/library-rules";
import { lookAfter, passes, unhurried } from "./support/page-clock";
import {
  apart,
  downloaded,
  drawing,
  lightness,
  onStage,
  patches,
  settled,
  speedOf,
} from "./support/patches";

const address = "/backgrounds/light-pour/playground";
const named = Object.keys(lightPourPresets).map((name) => ({
  name,
  url: `${address}?preset=${name}`,
}));
/**
 * How many frames are opened side by side: the browser that runs these tests draws at most four
 * WebGL canvases on a page and leaves any more of them blank.
 */
const together = 4;
const at = (root: Parameters<typeof onStage>[0]) => onStage(root, "light-pour");
const still = "entrance=false&flow=0&breathe=0&grain=0&specks=0";
const [across, down] = [96, 54];

/** Opens the light by itself on its stage; the card and the heading keep their places unseen. */
async function open(page: Page, query: string) {
  await unhurried(page);
  await openAnimation(page, `${address}?${query}`);
  const field = at(page);
  await drawing(field);
  await field.evaluate((element) => {
    for (const child of element.children)
      if (!child.matches("[aria-hidden=true]")) (child as HTMLElement).style.opacity = "0";
  });
  return field;
}

/** The card's sides as columns and rows of a picture `across` × `down` patches. */
async function cardIn(field: Locator) {
  const [box, card] = await Promise.all([
    field.boundingBox(),
    field.locator("[data-light-target]").boundingBox(),
  ]);
  if (!box || !card) throw new Error("no box");
  const col = (x: number) => Math.round(((x - box.x) / box.width) * across);
  const row = (y: number) => Math.round(((y - box.y) / box.height) * down);
  return {
    left: col(card.x),
    right: col(card.x + card.width),
    top: row(card.y),
    bottom: row(card.y + card.height),
    middle: col(card.x + card.width / 2),
  };
}

/** How light the picture is, patch by patch, and the light at a column and a row. */
async function lightOf(field: Locator) {
  await settled(field);
  const light = lightness(await patches(field, across, down));
  const ground = Math.min(...light);
  const spot = (x: number, y: number) =>
    (light[Math.max(0, Math.min(down - 1, y)) * across + Math.max(0, Math.min(across - 1, x))] ??
      ground) - ground;
  /** The brightest column in a row. */
  const brightest = (y: number) =>
    Array.from({ length: across }, (_, x) => x).reduce((best, x) =>
      spot(x, y) > spot(best, y) ? x : best,
    );
  return { light, spot, brightest };
}

test.describe("US-MOT-70 light-pour: the light on the card", () => {
  test.use({ colorScheme: "dark" });

  test("an upright beam lands on the card, flares along its top and pours over both corners", async ({
    page,
  }) => {
    const field = await open(page, `${still}&position=0.5&quietZone=off`);
    const card = await cardIn(field);
    const { spot, brightest } = await lightOf(field);
    // The beam stands upright over the card, and is brightest where it lands.
    for (const y of [Math.round(card.top * 0.3), Math.round(card.top * 0.7)])
      expect(Math.abs(brightest(y) - card.middle)).toBeLessThanOrEqual(3);
    const beam = spot(card.middle, card.top - 2);
    expect(beam).toBeGreaterThan(60);
    // Far from the card, above it, it is dark.
    expect(spot(card.middle - 25, Math.round(card.top * 0.5))).toBeLessThan(beam / 4);
    // The top edge is lit along its length, not only under the beam.
    const edge = (x: number) => Math.max(spot(x, card.top - 1), spot(x, card.top));
    expect(edge(card.left + 3)).toBeGreaterThan(18);
    expect(edge(card.right - 3)).toBeGreaterThan(18);
    // Light pours over each corner and down the outside of the card, fading as it falls.
    const middleDown = Math.round((card.top + card.bottom) / 2);
    for (const x of [card.left - 1, card.right + 1]) {
      const high = Math.max(
        spot(x, card.top + 2),
        spot(x - 1, card.top + 2),
        spot(x + 1, card.top + 2),
      );
      const low = Math.max(
        spot(x, card.bottom - 1),
        spot(x - 1, card.bottom - 1),
        spot(x + 1, card.bottom - 1),
      );
      expect(high).toBeGreaterThan(10);
      expect(low).toBeLessThan(high);
    }
    // Far below and beside the card it is dark again.
    expect(spot(card.left - 20, middleDown)).toBeLessThan(10);
  });

  test("the card's own face stays as it is, however bright the light", async ({ page }) => {
    const faces: number[][][] = [];
    for (const brightness of [0, 2]) {
      await openAnimation(page, `${address}?${still}&quietZone=off&brightness=${brightness}`);
      await drawing(at(page));
      await settled(at(page));
      const card = at(page).locator("[data-light-target]");
      // Inside its border, where its text is.
      faces.push(
        await patches(card, 12, 6).then((all) =>
          all.filter((_, i) => i % 12 > 0 && i % 12 < 11 && i > 12 && i < 60),
        ),
      );
    }
    expect(apart(faces[0] ?? [], faces[1] ?? [])).toBeLessThan(1.5);
  });

  test("follows the card every frame when it moves", async ({ page }) => {
    const field = await open(page, `${still}&position=0.5&quietZone=off`);
    const before = await cardIn(field);
    await lightOf(field);
    // Moved by hand, as a layout or an animation would move it: left and up, so far that the old
    // top's middle is clear of the card in its new place.
    await field.locator("[data-light-target]").evaluate((card: HTMLElement) => {
      card.style.transform = "translate(-60%, -60%)";
    });
    const after = await cardIn(field);
    expect(before.middle - after.middle).toBeGreaterThan(6);
    expect(before.top - after.top).toBeGreaterThan(6);
    // The light now runs along the card's new top and pours over its new corners, and where the
    // old top was there is no line any more.
    await expect
      .poll(
        async () => {
          const { spot } = await lightOf(field);
          return Math.min(
            spot(after.left + 3, after.top),
            spot(after.left - 1, after.top + 2) * 2,
            spot(after.right + 1, after.top + 2) * 2,
          );
        },
        { timeout: 10_000 },
      )
      .toBeGreaterThan(18);
    const { spot } = await lightOf(field);
    expect(spot(before.middle, before.top)).toBeLessThan(spot(after.left + 3, after.top) / 3);
  });

  test("follows the card when it changes size", async ({ page }) => {
    const field = await open(page, `${still}&position=0.5&quietZone=off`);
    const wide = await cardIn(field);
    const before = await lightOf(field);
    // The sheet that pours over the wide card's left corner.
    const corner = () => before.spot(wide.left - 1, wide.top + 2);
    expect(corner()).toBeGreaterThan(40);
    await field.locator("[data-light-target]").evaluate((card: HTMLElement) => {
      card.style.maxWidth = "12rem";
    });
    const narrow = await cardIn(field);
    expect(narrow.left - wide.left).toBeGreaterThan(4);
    // The light now pours over the narrow card's corner, and has left the wide card's corner.
    await expect
      .poll(
        async () => {
          const { spot } = await lightOf(field);
          return (
            spot(wide.left - 1, wide.top + 2) < corner() / 3 &&
            spot(narrow.left - 1, narrow.top + 2) > 40 &&
            spot(narrow.left + 2, narrow.top) > 10
          );
        },
        { timeout: 30_000 },
      )
      .toBe(true);
  });

  test("with no card it lands at `landing`", async ({ page }) => {
    const ends: number[] = [];
    for (const landing of [0.3, 1]) {
      const field = await open(page, `${still}&position=0.5&quietZone=off&landing=${landing}`);
      await field.locator("[data-light-target]").evaluate((card: HTMLElement) => {
        card.removeAttribute("data-light-target");
      });
      const { spot } = await lightOf(field);
      const column = Array.from({ length: down }, (_, y) => spot(across / 2, y));
      const top = Math.max(...column);
      // The lowest row with any of the beam's light.
      ends.push(column.reduce((last, value, y) => (value > top / 3 ? y : last), 0));
    }
    expect(ends[0]).toBeLessThan(down * 0.5);
    expect(ends[1]).toBeGreaterThan(down * 0.8);
  });

  test("moves its beam with `position`, and widens it with `beamWidth`", async ({ page }) => {
    const left = await lightOf(await open(page, `${still}&quietZone=off&position=0.1`));
    const right = await lightOf(await open(page, `${still}&quietZone=off&position=0.9`));
    const card = await cardIn(at(page));
    const y = Math.round(card.top * 0.6);
    expect(right.brightest(y) - left.brightest(y)).toBeGreaterThan((card.right - card.left) / 2);
    // How many columns of a fine picture, in a row above the card, are nearly as bright as the
    // beam's middle: a wider beam has a wider core. The glow around it is left out, since a busy
    // computer draws a smaller picture, which softens the glow of a narrow beam.
    const width = async (beamWidth: number) => {
      const field = await open(page, `${still}&quietZone=off&position=0.5&beamWidth=${beamWidth}`);
      await settled(field);
      const [wide, high] = [384, 216];
      const light = lightness(await patches(field, wide, high));
      const row = light.slice(
        Math.round((y / down) * high) * wide,
        (Math.round((y / down) * high) + 1) * wide,
      );
      const ground = Math.min(...row);
      const peak = Math.max(...row) - ground;
      return row.filter((value) => value - ground > peak * 0.7).length;
    };
    expect(await width(3)).toBeGreaterThan((await width(0.3)) + 3);
  });

  test("is rich ink on a light page, in its own colour", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    const field = await open(page, `${still}&quietZone=off&color=%2300aa33&color2=%2300aa33`);
    await settled(field);
    const picture = await patches(field, across, down);
    const green = picture.filter(([r = 0, g = 0, b = 0]) => g > r + 25 && g > b + 25);
    expect(green.length / picture.length).toBeGreaterThan(0.02);
  });
});

test.describe("US-MOT-70 light-pour: its finest light", () => {
  test.use({ colorScheme: "dark" });

  // Each is fine detail that a coarse picture averages away, so it is looked at closely.
  for (const [name, most] of [
    ["specks", 2],
    ["grain", 1],
    ["dotTexture", 1],
  ] as const)
    test(`${name} changes the fine light of the picture`, async ({ page }) => {
      const pictures: number[][][] = [];
      for (const value of [0, most]) {
        const plain = { grain: 0, specks: 0, dotTexture: 0, [name]: value };
        const own = Object.entries(plain).map(([key, one]) => `${key}=${one}`);
        const query = ["entrance=false&flow=0&breathe=0&quietZone=off", ...own].join("&");
        pictures.push(await patches(await open(page, query), 384, 216));
      }
      expect(apart(pictures[0] ?? [], pictures[1] ?? [])).toBeGreaterThan(0.3);
    });
});

test.describe("US-MOT-70 light-pour: every preset", () => {
  test.use({ viewport: libraryViewport });

  for (const scheme of ["light", "dark"] as const)
    test(`is told apart at a glance, and none flashes (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      const seen: [string, number[][]][] = [];
      for (const group of groupsOf(named, together)) {
        const opened = await openTogether(page, group);
        for (const { frame } of opened.frames) await drawing(at(frame));
        expect(await flashes(page, opened, 4_000)).toEqual([]);
        await setHidden(opened, true);
        for (const { name, frame } of opened.frames) {
          const picture = await patches(at(frame));
          for (const [other, one] of seen)
            expect.soft(apart(one, picture), `${name} and ${other}`).toBeGreaterThan(4);
          seen.push([name, picture]);
        }
        expect(opened.errors).toEqual([]);
        await page.unroute("**/library-rules");
      }
    });

  test("shows a still version without WebGL2, and no error", async ({ page }) => {
    const opened = await openTogether(page, named.slice(0, 2), { withoutWebGL: true });
    for (const { name, frame } of opened.frames) {
      await expect(at(frame).locator("[data-fallback]"), name).toBeVisible();
      await expect(at(frame).locator("canvas"), name).toHaveCount(0);
      // The card is still there over it.
      await expect(at(frame).getByRole("button", { name: "Start a trial" }), name).toBeVisible();
    }
    expect(opened.errors).toEqual([]);
  });

  test("holds one still frame with reduced motion, the same each time", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const look = async () => {
      const seen: number[][][] = [];
      for (const group of groupsOf(named, together)) {
        const opened = await openTogether(page, group);
        for (const { name, frame } of opened.frames) {
          const field = at(frame);
          await drawing(field);
          await expect(field, name).toHaveAttribute("data-still", "");
          const before = await patches(field);
          await field.hover({ position: { x: 60, y: 60 } });
          await field.click({ position: { x: 90, y: 60 } });
          expect.soft(apart(before, await patches(field)), name).toBe(0);
          seen.push(before);
        }
        await page.unroute("**/library-rules");
      }
      return seen;
    };
    expect(await look()).toEqual(await look());
  });
});

/** What a still frame in patches can't show: how it moves and answers, and fine detail. */
const unseen = [
  "quality",
  "paused",
  "flow",
  "breathe",
  "followPointer",
  "pointerPull",
  "pointerSize",
  "clickEffect",
  "entrance",
  "grain",
  "specks",
  "dotTexture",
  "revealSrc",
  "revealSize",
  "revealOpacity",
  "landing",
];

test("US-MOT-70 light-pour: every control it shows changes the picture", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  const tries = Object.keys(controls.shape)
    .filter((name) => !name.startsWith("quiet") && !unseen.includes(name))
    .flatMap((name) => {
      const field = (
        controls.shape[name as keyof typeof controls.shape] as z.ZodDefault
      ).unwrap() as {
        options?: string[];
        minValue?: number | null;
        maxValue?: number | null;
      };
      const values = field.options?.includes("accent")
        ? ["%2300ff66"]
        : (field.options ??
          (typeof field.minValue === "number" ? [field.minValue, field.maxValue] : [true, false]));
      return values.map((value) => ({ name, url: `${address}?quietZone=off&${name}=${value}` }));
    });
  const most: Record<string, number> = {};
  let rest: number[][] = [];
  for (const group of groupsOf(
    [{ name: "", url: `${address}?quietZone=off` }, ...tries],
    together,
  )) {
    const opened = await openTogether(page, group);
    for (const { name, frame } of opened.frames) {
      await drawing(at(frame));
      const picture = await patches(at(frame));
      if (name) most[name] = Math.max(most[name] ?? 0, apart(rest, picture));
      else rest = picture;
    }
    await page.unroute("**/library-rules");
  }
  expect(Object.keys(most).length).toBeGreaterThan(10);
  for (const [name, change] of Object.entries(most))
    expect.soft(change, name).toBeGreaterThan(0.25);
});

test.describe("US-MOT-70 light-pour: the pointer and a click", () => {
  test.use({ colorScheme: "dark" });

  test("the pointer brightens the light near it, and it eases back", async ({ page }) => {
    const field = await open(page, `${still}&quietZone=off`);
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    const away = () => page.mouse.move(box.x + box.width / 2, box.y + box.height + 200);
    await away();
    const rest = await settled(field);
    const card = await cardIn(field);
    await page.mouse.move(
      box.x + ((card.middle - 4) / across) * box.width,
      box.y + ((card.top - 6) / down) * box.height,
      { steps: 8 },
    );
    const touched = await settled(field);
    expect(apart(rest, touched)).toBeGreaterThan(0.4);
    await away();
    await expect
      .poll(async () => apart(rest, await patches(field)), { timeout: 20_000 })
      .toBeLessThan(apart(rest, touched) / 3);
  });

  test("a click sends a wave of light along the beam and the sheets", async ({ page }) => {
    const field = await open(page, `${still}&quietZone=off`);
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    // The pointer stays away from it, so that only the click's light is seen.
    const away = () => page.mouse.move(box.x + box.width / 2, box.y + box.height + 200);
    await away();
    const rest = await settled(field);
    const click = async () => {
      await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.3);
      await away();
    };
    const clicked: number[] = [];
    for (const ms of [150, 350, 700])
      clicked.push(apart(rest, await lookAfter(page, click, ms, () => patches(field))));
    expect(Math.max(...clicked)).toBeGreaterThan(0.4);
    await expect
      .poll(async () => apart(rest, await patches(field)), { timeout: 20_000 })
      .toBeLessThan(0.2);
  });

  test("paused holds the picture where it is", async ({ page }) => {
    const field = await open(page, "paused=true");
    await expect(field).toHaveAttribute("data-paused", "");
    const first = await patches(field);
    await passes(page, 700);
    expect(apart(first, await patches(field))).toBe(0);
  });
});

test.describe("US-MOT-70 light-pour: its download", () => {
  test.use({ colorScheme: "dark" });

  test("shows the card, the beam on it and the light pouring off it", async ({ page }) => {
    await openAnimation(page, `${address}?${still}&quietZone=off&position=0.5`);
    await drawing(at(page));
    await settled(at(page));
    const { name, light } = await downloaded(page);
    expect(name).toMatch(/light-pour/);
    const ground = Math.min(...light);
    const spot = (x: number, y: number) => (light[y * 24 + x] ?? ground) - ground;
    // The card sits low in the middle: the beam above it is bright and the sides dark.
    const beam = Math.max(...[2, 3, 4, 5].map((y) => Math.max(spot(11, y), spot(12, y))));
    expect(beam).toBeGreaterThan(12);
    expect(spot(1, 3)).toBeLessThan(beam / 3);
    // The card's face is drawn, an even panel below the beam.
    const face = [8, 9].map((y) => spot(12, y));
    expect(Math.abs((face[0] ?? 0) - (face[1] ?? 0))).toBeLessThan(25);
  });
});

// 50 fps for five seconds and no long task, on a processor slowed four times, in every preset.
test.describe("US-MOT-70 light-pour: every preset keeps its speed", () => {
  test.describe.configure({ mode: "default", retries: 0 });
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const { name, url } of named)
    test(`${name} keeps 50 fps for 5 s with no long task @perf`, async ({ page }) => {
      await openAnimation(page, url);
      await drawing(at(page));
      const { fps, longest, size } = await speedOf(page, at(page));
      test.info().annotations.push({
        type: "measured",
        description: `${Math.round(fps)} fps, longest task ${Math.round(longest)} ms, ${size}`,
      });
      expect.soft(fps, `frames a second at ${size}`).toBeGreaterThanOrEqual(50);
      expect.soft(longest, "the longest task, in ms").toBeLessThanOrEqual(50);
    });
});
