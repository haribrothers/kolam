import { expect, type Locator, test } from "@playwright/test";
import { controls } from "../../../packages/ui/src/dawn-glow/controls";
import { controlsByShape } from "../../../packages/ui/src/dawn-glow/looks";
import { dawnGlowHomes, dawnGlowPresets } from "../../../packages/ui/src/dawn-glow/presets";
import { openAnimation, showRail } from "./support/animation-playground";
import { libraryViewport } from "./support/library-rules";
import { passes } from "./support/page-clock";
import { apart, lightness, onStage, patches, speedOf } from "./support/patches";
import { textContrast } from "./support/quiet";
import { openAlone, testShaderStyles } from "./support/shader-styles";

const { bands: _, ...homes } = dawnGlowHomes;
const isBands = (preset: object) => "shape" in preset && preset.shape === "bands";
const all = Object.entries(dawnGlowPresets);

// The slanted bands are plain CSS, so they have tests of their own below.
testShaderStyles({
  item: "dawn-glow",
  component: "DawnGlow",
  mark: "data-glow",
  story: "US-MOT-72",
  prop: "shape",
  homes,
  presets: Object.fromEntries(all.filter(([, preset]) => !isBands(preset))),
  controls,
  controlsByStyle: controlsByShape,
  // Fine enough to vanish in patches; a test below looks at it in pixels.
  unseen: ["colorSpeed", "grain"],
});

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const still = "entrance=false&speed=0&quietZone=off&grain=0";
const [across, down] = [96, 48];
const seen = async (field: Locator) => {
  const picture = await patches(field, across, down);
  const light = lightness(picture);
  return {
    picture,
    light,
    /** How far down each column the light reaches, 0 to 1. */
    depths: Array.from({ length: across }, (_, x) => {
      const lit = Array.from({ length: down }, (__, y) => light[y * across + x] ?? 0);
      return (lit.findLastIndex((value) => value > 45) + 1) / down;
    }),
    rows: Array.from({ length: down }, (_, y) => mean(light.slice(y * across, (y + 1) * across))),
  };
};

test.describe("US-MOT-72 dawn-glow: what each shape shows", () => {
  test.use({ colorScheme: "dark" });

  test("curtain: three to five colours side by side at the top with no gaps, and nothing below its waving edge", async ({
    page,
  }) => {
    const { picture, light, depths, rows } = await seen(await openAlone(page, "dawn-glow", still));
    // Full strength along the top, from side to side, with no gap.
    expect(Math.min(...light.slice(0, across))).toBeGreaterThan(80);
    const top = picture.slice(0, across);
    const strong = top.filter((rgb) => Math.max(...rgb) - Math.min(...rgb) > 50).length;
    expect(strong / across).toBeGreaterThan(0.8);
    const hues = new Set(
      top.map(([r = 0, g = 0, b = 0]) => {
        const [high, low] = [Math.max(r, g, b), Math.min(r, g, b)];
        const turn =
          high === r
            ? (g - b) / (high - low)
            : high === g
              ? 2 + (b - r) / (high - low)
              : 4 + (r - g) / (high - low);
        return Math.round(((turn + 6) % 6) * 1.5);
      }),
    );
    expect(hues.size).toBeGreaterThanOrEqual(3);
    // It fills about the upper half, deeper on one side, and everything under it is empty.
    expect(mean(depths)).toBeGreaterThan(0.3);
    expect(mean(depths)).toBeLessThan(0.65);
    expect(Math.max(...depths) - Math.min(...depths)).toBeGreaterThan(0.07);
    expect(Math.max(...rows.slice(Math.round(down * 0.8)))).toBeLessThan(26);
  });

  test("curtain: its edge reaches down toward the pointer", async ({ page }) => {
    const field = await openAlone(page, "dawn-glow", still);
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    const reach = async (from: number, to: number) =>
      mean((await seen(field)).depths.slice(across * from, across * to));
    const [near, far] = [await reach(0.65, 0.75), await reach(0.05, 0.2)];
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.6);
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.65, { steps: 8 });
    await expect.poll(() => reach(0.65, 0.75), { timeout: 15_000 }).toBeGreaterThan(near + 0.07);
    expect(Math.abs((await reach(0.05, 0.2)) - far)).toBeLessThan(0.05);
  });

  test("curtain: hangs from the bottom edge when told to", async ({ page }) => {
    const { rows } = await seen(await openAlone(page, "dawn-glow", `${still}&origin=bottom`));
    expect(rows.at(-1)).toBeGreaterThan(80);
    expect(Math.max(...rows.slice(0, 8))).toBeLessThan(26);
  });

  test("curtain: unrolls from the top when it first shows", async ({ page }) => {
    await openAnimation(page, "/backgrounds/dawn-glow/playground?quietZone=off");
    const field = onStage(page, "dawn-glow");
    const depth = async () => mean((await seen(field)).depths);
    await expect(field.locator("canvas")).toBeVisible();
    const first = await depth();
    await expect.poll(depth, { timeout: 20_000 }).toBeGreaterThan(Math.max(0.3, first + 0.05));
  });

  test("wave: one band from edge to edge, two thirds of the box empty, white bodies and thin threads", async ({
    page,
  }) => {
    const { picture, light } = await seen(
      await openAlone(page, "dawn-glow", `shape=wave&${still}`),
    );
    expect(light.filter((value) => value < 30).length / light.length).toBeGreaterThan(2 / 3);
    const column = (x: number) =>
      Array.from({ length: down }, (_, y) => light[y * across + x] ?? 0);
    const peaks = Array.from({ length: across }, (_, x) => Math.max(...column(x)));
    expect(Math.min(...peaks)).toBeGreaterThan(30);
    // It swells into bright bodies, nearly white, and narrows between them.
    const thick = Array.from({ length: across }, (_, x) => column(x).filter((v) => v > 60).length);
    expect(Math.max(...thick)).toBeGreaterThanOrEqual(3);
    expect(Math.min(...thick)).toBeLessThanOrEqual(1);
    expect(picture.some((rgb) => Math.min(...rgb) > 200)).toBe(true);
    // Its colour shifts along its length.
    const warm = picture.some(([r = 0, , b = 0]) => r > b + 40);
    const cool = picture.some(([r = 0, , b = 0]) => b > r + 40);
    expect([warm, cool]).toEqual([true, true]);
  });

  test("wave: bends toward the pointer", async ({ page }) => {
    const field = await openAlone(page, "dawn-glow", `shape=wave&${still}`);
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    /** How far down the band is at 0.3 of the way across, 0 to 1. */
    const place = async () => {
      const { light } = await seen(field);
      const x = Math.round(across * 0.3);
      const heat = Array.from({ length: down }, (_, y) => (light[y * across + x] ?? 0) ** 3);
      return heat.reduce((sum, value, y) => sum + value * y, 0) / mean(heat) / down / down;
    };
    const rest = await place();
    await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.75);
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.75, { steps: 6 });
    await expect.poll(place, { timeout: 15_000 }).toBeGreaterThan(rest + 0.04);
  });

  test("grain is a fine one, over what is lit", async ({ page }) => {
    for (const shape of Object.keys(dawnGlowHomes)) {
      const rough = async (grain: number) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        const query = `shape=${shape}&quietZone=off&grain=${grain}`;
        const address = `/backgrounds/dawn-glow/playground?${query}`;
        await openAnimation(page, address);
        const field = onStage(page, "dawn-glow");
        if (shape !== "bands") await openAlone(page, "dawn-glow", query);
        const box = await field.boundingBox();
        if (!box) throw new Error("no box");
        return patches(field, Math.round(box.width), Math.round(box.height));
      };
      expect.soft(apart(await rough(0), await rough(1)), shape).toBeGreaterThan(0.25);
    }
  });
});

test.describe("US-MOT-72 dawn-glow: the slanted bands of US-MOT-26", () => {
  const address = "/backgrounds/dawn-glow/playground";
  const names = all.filter(([, preset]) => isBands(preset)).map(([name]) => name);
  const open = async (page: Parameters<typeof openAnimation>[0], query: string) => {
    await openAnimation(page, `${address}?${query}`);
    const field = onStage(page, "dawn-glow");
    await expect(field).toHaveAttribute("data-glow", "bands");
    await expect(field.locator("canvas")).toHaveCount(0);
    return field;
  };

  test("drift slowly, and hold one still frame with reduced motion", async ({ page }) => {
    const field = await open(page, "shape=bands&speed=3");
    const first = await patches(field);
    await expect.poll(async () => apart(first, await patches(field))).toBeGreaterThan(1);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const quiet = await open(page, "shape=bands");
    await expect(quiet).toHaveAttribute("data-still", "");
    const rest = await patches(quiet);
    await passes(page, 600);
    expect(apart(rest, await patches(quiet))).toBe(0);
  });

  for (const scheme of ["light", "dark"] as const)
    test(`each preset has a look of its own, and leaves the text readable (${scheme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      const looks: [string, number[][]][] = [];
      for (const name of names) {
        const field = await open(page, `preset=${name}`);
        const picture = await patches(field);
        for (const [other, one] of looks)
          expect.soft(apart(one, picture), `${name} and ${other}`).toBeGreaterThan(4);
        looks.push([name, picture]);
        await expect
          .poll(() => textContrast(field), { message: name, timeout: 10_000 })
          .toBeGreaterThanOrEqual(4.5);
      }
    });

  test("every control they show changes the picture", async ({ page }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
    const rest = await patches(await open(page, "shape=bands&quietZone=off"));
    const tries = {
      ...{ scale: 2, origin: "bottom", angle: 60, bands: 6, intensity: "soft", brightness: 0.2 },
      ...{ glow: 1, edgeFade: 1, opacity: 0.2, seed: 9, color1: "chart-4", color2: "accent" },
      ...{ color3: "accent", color4: "accent", color5: "accent" },
    };
    const shown = (controlsByShape.bands ?? []).filter(
      (name) => !["shape", "speed", "grain", "paused"].includes(name) && !name.startsWith("quiet"),
    );
    expect(Object.keys(tries).sort()).toEqual([...shown].sort());
    for (const [name, value] of Object.entries(tries)) {
      const field = await open(page, `shape=bands&quietZone=off&${name}=${value}`);
      expect.soft(apart(rest, await patches(field)), name).toBeGreaterThan(0.25);
    }
  });

  test("their playground shows only the controls they use", async ({ page }) => {
    await page.setViewportSize(libraryViewport);
    await open(page, "shape=bands");
    const rail = await showRail(page, "Props");
    for (const prop of ["angle", "bands", "intensity", "origin"])
      await expect(rail.locator(`[data-control="${prop}"]`)).toHaveCount(1);
    for (const prop of ["height", "ripple", "quality", "followPointer", "clickEffect"])
      await expect(rail.locator(`[data-control="${prop}"]`)).toHaveCount(0);
  });

  test.describe("keep their speed", () => {
    test.describe.configure({ mode: "default", retries: 0 });
    test.use({ viewport: { width: 1280, height: 800 } });

    for (const name of names)
      test(`${name} keeps 50 fps for 5 s with no long task @perf`, async ({ page }) => {
        const { fps, longest } = await speedOf(page, await open(page, `preset=${name}`));
        test.info().annotations.push({
          type: "measured",
          description: `${Math.round(fps)} fps, longest task ${Math.round(longest)} ms, CSS`,
        });
        expect.soft(fps, "frames a second").toBeGreaterThanOrEqual(50);
        expect.soft(longest, "the longest task, in ms").toBeLessThanOrEqual(50);
      });
  });
});
