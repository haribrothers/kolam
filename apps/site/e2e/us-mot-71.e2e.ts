import { expect, test } from "@playwright/test";
import { openAnimation, pickPreset, showRail } from "./support/animation-playground";
import {
  flashes,
  groupsOf,
  libraryViewport,
  type Opened,
  openTogether,
  perPage,
  setHidden,
} from "./support/library-rules";
import { lookAfter, unhurried } from "./support/page-clock";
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
import { textContrast } from "./support/quiet";

const playground = "/backgrounds/pulli-relief/playground";
const presets = [
  "draped-silk",
  "marina-swell",
  "temple-pond",
  "loom-lines",
  "meter-wall",
  "lamp-wall",
  "monsoon-cloud",
  "mixed-marks",
] as const;
const surfaces = ["cloth", "sea", "pond", "cloud", "flat"] as const;
const marks = ["pulli", "slat", "square", "shapes", "glyph"] as const;
const every = (key: string, values: readonly string[], more = "") =>
  values.map((value) => ({ name: value, url: `${playground}?${key}=${value}${more}` }));
const reliefs = async (opened: Opened) => {
  for (const { frame } of opened.frames) await drawing(onStage(frame, "pulli-relief"));
};

test.beforeEach(({ page }) => unhurried(page));

test.describe("US-MOT-71 pulli-relief", () => {
  test.use({ viewport: libraryViewport });

  for (const scheme of ["light", "dark"] as const) {
    test(`shows every preset as a picture of its own, without a flash (${scheme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      const pictures: { name: string; picture: number[][] }[] = [];
      for (const group of groupsOf(every("preset", presets), perPage)) {
        const opened = await openTogether(page, group);
        await reliefs(opened);
        expect(await flashes(page, opened, 4_000)).toEqual([]);
        await setHidden(opened, true);
        for (const { name, frame } of opened.frames)
          pictures.push({ name, picture: await patches(onStage(frame, "pulli-relief")) });
        expect(opened.errors).toEqual([]);
        await page.unroute("**/library-rules");
      }
      for (const [i, one] of pictures.entries())
        for (const other of pictures.slice(i + 1))
          expect
            .soft(apart(one.picture, other.picture), `${one.name}, ${other.name}`)
            .toBeGreaterThan(6);
    });

    test(`leaves the text readable in every preset (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      for (const group of groupsOf(every("preset", presets), perPage)) {
        const opened = await openTogether(page, group);
        await reliefs(opened);
        for (const { name, frame } of opened.frames)
          expect
            .soft(await textContrast(onStage(frame, "pulli-relief")), name)
            .toBeGreaterThanOrEqual(4.5);
        await page.unroute("**/library-rules");
      }
    });
  }

  test("is a picture with large bright areas and large dark ones on every surface", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    const opened = await openTogether(page, every("surface", surfaces, "&quietZone=off"));
    await reliefs(opened);
    for (const { name, frame } of opened.frames)
      await expect(async () => {
        const light = lightness(await patches(onStage(frame, "pulli-relief")));
        const bright = Math.max(...light);
        const share = (test: (value: number) => boolean) =>
          light.filter(test).length / light.length;
        expect(bright, `${name} has light in it`).toBeGreaterThan(70);
        // An even field of marks would be the same everywhere.
        expect(
          share((value) => value < 18 + bright * 0.25),
          `${name}, dark`,
        ).toBeGreaterThan(0.2);
        expect(
          share((value) => value > bright * 0.4),
          `${name}, bright`,
        ).toBeGreaterThan(0.06);
      }).toPass({ timeout: 30_000 });
  });

  test("draws the same cloth in slats, pixels, mixed shapes and glyphs", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    const opened = await openTogether(page, every("mark", marks, "&quietZone=off"));
    await reliefs(opened);
    const pictures = [];
    for (const { frame } of opened.frames)
      pictures.push(lightness(await patches(onStage(frame, "pulli-relief"))));
    const dots = pictures[0] ?? [];
    const mean = (list: readonly number[]) => list.reduce((a, b) => a + b, 0) / list.length;
    /** How alike the light and dark of two pictures lie: 1 is the same. */
    const alike = (one: readonly number[], other: readonly number[]) => {
      const [a, b] = [mean(one), mean(other)];
      const sum = (pick: (x: number, y: number) => number) =>
        one.reduce((all, x, i) => all + pick(x - a, (other[i] ?? 0) - b), 0);
      return sum((x, y) => x * y) / Math.sqrt(sum((x) => x * x) * sum((_, y) => y * y));
    };
    for (const [i, picture] of pictures.entries())
      expect.soft(alike(dots, picture), marks[i]).toBeGreaterThan(0.8);
  });

  test("prints the clouds in each shading's own texture", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    const shadings = ["none", "dots", "lines", "crosshatch", "speckle"];
    const opened = await openTogether(page, every("surface=cloud&shading", shadings));
    await reliefs(opened);
    const shots: string[] = [];
    for (const { frame } of opened.frames)
      shots.push((await onStage(frame, "pulli-relief").screenshot()).toString("base64"));
    expect(new Set(shots).size).toBe(shadings.length);
  });

  test("shows a still version in its colours without WebGL2, and no error", async ({ page }) => {
    const opened = await openTogether(page, every("surface", surfaces), { withoutWebGL: true });
    for (const { name, frame } of opened.frames) {
      const relief = onStage(frame, "pulli-relief");
      await expect(relief.locator("[data-fallback]"), name).toBeVisible();
      await expect(relief.locator("canvas"), name).toHaveCount(0);
    }
    expect(opened.errors).toEqual([]);
  });

  test("shows the still version when the context is lost", async ({ page }) => {
    const opened = await openTogether(page, every("surface", surfaces));
    for (const { name, frame } of opened.frames) {
      const relief = onStage(frame, "pulli-relief");
      await drawing(relief);
      await frame.evaluate(() => {
        for (const context of window.libraryWatch.contexts)
          context.getExtension("WEBGL_lose_context")?.loseContext();
      });
      await expect(relief.locator("[data-fallback]"), name).toBeVisible();
    }
    expect(opened.errors.filter((error) => !error.includes("CONTEXT_LOST"))).toEqual([]);
  });

  test("holds one still frame with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const opened = await openTogether(page, every("surface", surfaces));
    await reliefs(opened);
    for (const { name, frame } of opened.frames) {
      const relief = onStage(frame, "pulli-relief");
      await expect(relief, name).toHaveAttribute("data-still", "");
      const before = await patches(relief);
      await relief.hover({ position: { x: 60, y: 60 } });
      await relief.click({ position: { x: 90, y: 60 } });
      expect.soft(apart(before, await patches(relief)), name).toBe(0);
    }
  });
});

test.describe("US-MOT-71 pulli-relief answers", () => {
  test.use({ colorScheme: "dark" });

  for (const effect of ["stir", "light", "swell", "clear"])
    test(`the pointer: ${effect}`, async ({ page }) => {
      // The surface stands still, so what changes in it is the answer.
      await openAnimation(
        page,
        `${playground}?speed=0&entrance=false&pointerEffect=${effect}&pointerSize=120`,
      );
      const relief = onStage(page, "pulli-relief");
      await drawing(relief);
      const rest = await settled(relief);
      const box = await relief.boundingBox();
      if (!box) throw new Error("no box");
      for (let i = 0; i <= 12; i++)
        await page.mouse.move(box.x + box.width * (0.1 + 0.015 * i), box.y + box.height * 0.3);
      // While the pointer stays, so does its mark; what it left behind settles.
      await expect(async () => {
        expect(apart(rest, await patches(relief))).toBeGreaterThan(0.6);
      }).toPass({ timeout: 10_000 });
      await page.mouse.move(2, 2);
      expect(apart(rest, await settled(relief))).toBeLessThan(0.2);
    });

  test("a click sends one ring outward, which passes", async ({ page }) => {
    await openAnimation(
      page,
      `${playground}?speed=0&entrance=false&pointerEffect=none&ringSpeed=0.4`,
    );
    const relief = onStage(page, "pulli-relief");
    await drawing(relief);
    const rest = await settled(relief);
    const click = () => relief.click({ position: { x: 90, y: 80 } });
    const ringed: number[] = [];
    for (const ms of [300, 700, 1_200])
      ringed.push(apart(rest, await lookAfter(page, click, ms, () => patches(relief))));
    expect(Math.max(...ringed)).toBeGreaterThan(0.5);
    await expect(async () => {
      expect(apart(rest, await patches(relief))).toBeLessThan(0.1);
    }).toPass({ timeout: 30_000 });
  });

  test("leaves the cut-out word empty, and says it in the page as text", async ({ page }) => {
    const open = async (word: string) => {
      await openAnimation(
        page,
        `${playground}?speed=0&entrance=false&quietZone=off&density=2&cutoutSize=1&cutout=${word}`,
      );
      const relief = onStage(page, "pulli-relief");
      await drawing(relief);
      return lightness(await settled(relief));
    };
    const whole = await open("");
    const cut = await open("Vanakkam");
    await expect(onStage(page, "pulli-relief").getByText("Vanakkam")).toBeAttached();
    const middle = (light: number[]) =>
      light
        .filter((_, i) => Math.floor(i / 24) >= 5 && Math.floor(i / 24) <= 6)
        .reduce((a, b) => a + b, 0);
    expect(middle(cut)).toBeLessThan(middle(whole) * 0.8);
  });

  for (const surface of ["sea", "flat"])
    test(`can be downloaded as it stands on the stage: ${surface}`, async ({ page }) => {
      await openAnimation(page, `${playground}?surface=${surface}&entrance=false`);
      await drawing(onStage(page, "pulli-relief"));
      const { name, light } = await downloaded(page);
      expect(name).toBe("pulli-relief-1920x1080.jpg");
      expect(Math.max(...light) - Math.min(...light)).toBeGreaterThan(40);
    });

  test("its playground starts each surface from its own preset, with the controls it uses", async ({
    page,
  }) => {
    await openAnimation(page, playground);
    const rail = await showRail(page, "Props");
    const has = (prop: string, count: 0 | 1) =>
      expect(rail.locator(`[data-control="${prop}"]`), prop).toHaveCount(count);
    await has("markHeight", 0);
    await has("characters", 0);
    await rail.getByRole("combobox", { name: "Surface" }).click();
    await page.getByRole("option", { name: "Level wall" }).click();
    await expect(onStage(page, "pulli-relief")).toHaveAttribute("data-surface", "flat");
    await expect(rail.getByRole("combobox", { name: "Preset" })).toHaveText("Meter wall");
    await has("markHeight", 1);
    await has("lean", 1);
    await pickPreset(page, "Temple pond");
    await expect(onStage(page, "pulli-relief")).toHaveAttribute("data-surface", "pond");
    await drawing(onStage(page, "pulli-relief"));
  });
});

// The speed rule for every item measures its defaults only, so each preset is measured here too.
test.describe("US-MOT-71 pulli-relief keeps its speed", () => {
  test.describe.configure({ mode: "default", retries: 1 });
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const { name, url } of every("preset", presets))
    test(`pulli-relief ${name} keeps 50 fps for 5 s with no long task @perf`, async ({ page }) => {
      await openAnimation(page, url);
      await drawing(onStage(page, "pulli-relief"));
      const { fps, longest, size } = await speedOf(page, onStage(page, "pulli-relief"));
      test.info().annotations.push({
        type: "measured",
        description: `${fps.toFixed(1)} fps, ${longest} ms, ${size}`,
      });
      expect.soft(fps, `frames a second at ${size}`).toBeGreaterThanOrEqual(50);
      expect.soft(longest, "the longest task, in ms").toBeLessThanOrEqual(50);
    });
});
